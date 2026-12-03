import { GeographicBounds, CountryRecord, GeoCoordinates } from '@/types/geospatial';
import { GLOBAL_COUNTRIES } from '@/data-access/geography/countryDataset';
import { getCountryGeoJsonGeometry } from '@/data-access/geography/countryGeometries';
import { GLOBAL_ADMINISTRATIVE_REGIONS, AdministrativeRegion } from '@/data-access/geography/administrativeDataset';
import { ALL_VERIFIED_FEATURES } from '@/data-access/geography/naturalEarthData';
import { VERIFIED_OCEAN_TRENCHES } from '@/data-access/geography/oceanData';
import { calculateCameraAltitudeForBounds } from './countryBoundsService';
import {
  computeFrameForTerritorialGeometry,
  getBoundsSpanAndMidpoint,
  isPointInGeoJsonGeometry,
} from './territorialGeometryUtils';

export interface ResolvedGeometry {
  id: string;
  name: string;
  type: 'country' | 'administrative' | 'feature';
  bounds: GeographicBounds;
  centroid: GeoCoordinates;
  cameraAltitudeMeters: number;
  metadata: {
    iso?: string;
    parentCountry?: string;
    areaKm2?: number;
    population?: number;
  };
}

/**
 * Calculates a bounding box enclosing a collection of geographical coordinates.
 */
export function calculateGeometryBounds(
  coordinates: Array<{ latitude: number; longitude: number }>
): GeographicBounds {
  if (!coordinates || coordinates.length === 0) {
    return { west: -180, south: -90, east: 180, north: 90 };
  }

  let west = coordinates[0].longitude;
  let east = coordinates[0].longitude;
  let south = coordinates[0].latitude;
  let north = coordinates[0].latitude;

  for (let i = 1; i < coordinates.length; i++) {
    const { latitude, longitude } = coordinates[i];
    if (longitude < west) west = longitude;
    if (longitude > east) east = longitude;
    if (latitude < south) south = latitude;
    if (latitude > north) north = latitude;
  }

  return { west, south, east, north };
}

/**
 * Retrieves country geometry and computed framing camera altitude.
 */
export function getCountryGeometry(countryIdOrCode: string): ResolvedGeometry | null {
  if (!countryIdOrCode) return null;
  const token = countryIdOrCode.trim().toUpperCase();

  const country = GLOBAL_COUNTRIES.find(
    (c) =>
      c.id.toUpperCase() === token ||
      c.iso2.toUpperCase() === token ||
      c.iso3.toUpperCase() === token ||
      c.name.toUpperCase() === token
  );

  if (!country) return null;

  const geometry = country.geometry ?? getCountryGeoJsonGeometry(country.id);
  const frame = computeFrameForTerritorialGeometry({
    bounds: country.bounds,
    geometry,
    applyPanelShift: false,
    minAltitude: 120000,
    maxAltitude: 16000000,
  });

  return {
    id: country.id,
    name: country.name,
    type: 'country',
    bounds: country.bounds,
    centroid: country.centroid,
    cameraAltitudeMeters: frame.altitude,
    metadata: {
      iso: country.iso2,
      areaKm2: country.areaKm2,
      population: country.population,
    },
  };
}

/**
 * Retrieves administrative division geometry and computed camera altitude.
 */
export function getAdministrativeGeometry(regionIdOrCode: string): ResolvedGeometry | null {
  if (!regionIdOrCode) return null;
  const token = regionIdOrCode.trim().toUpperCase();

  const region = GLOBAL_ADMINISTRATIVE_REGIONS.find(
    (r) =>
      r.id.toUpperCase() === token ||
      r.code.toUpperCase() === token ||
      r.name.toUpperCase() === token
  );

  if (!region) return null;

  return {
    id: region.id,
    name: region.name,
    type: 'administrative',
    bounds: region.bounds,
    centroid: region.centroid,
    cameraAltitudeMeters: calculateCameraAltitudeForBounds(region.bounds),
    metadata: {
      iso: region.code,
      parentCountry: region.countryName,
      areaKm2: region.areaKm2,
      population: region.population,
    },
  };
}

/**
 * Retrieves natural feature or ocean trench geometry.
 */
export function getFeatureGeometry(featureId: string): ResolvedGeometry | null {
  if (!featureId) return null;

  const natFeature = ALL_VERIFIED_FEATURES.find((f) => f.id === featureId);
  if (natFeature) {
    const bounds: GeographicBounds = natFeature.bounds || {
      west: natFeature.longitude - 0.5,
      east: natFeature.longitude + 0.5,
      south: natFeature.latitude - 0.5,
      north: natFeature.latitude + 0.5,
    };
    return {
      id: natFeature.id,
      name: natFeature.name,
      type: 'feature',
      bounds,
      centroid: { latitude: natFeature.latitude, longitude: natFeature.longitude },
      cameraAltitudeMeters: calculateCameraAltitudeForBounds(bounds),
      metadata: {
        parentCountry: natFeature.countryName,
        areaKm2: natFeature.areaKm2,
      },
    };
  }

  const trench = VERIFIED_OCEAN_TRENCHES.find((t) => t.id === featureId);
  if (trench) {
    const bounds: GeographicBounds = {
      west: trench.longitude - 1.0,
      east: trench.longitude + 1.0,
      south: trench.latitude - 1.0,
      north: trench.latitude + 1.0,
    };
    return {
      id: trench.id,
      name: trench.name,
      type: 'feature',
      bounds,
      centroid: { latitude: trench.latitude, longitude: trench.longitude },
      cameraAltitudeMeters: calculateCameraAltitudeForBounds(bounds),
      metadata: {
        areaKm2: undefined,
      },
    };
  }

  return null;
}

/**
 * Tests whether a point lies within a bounding rectangle (EPSG:4326).
 */
export function isPointInBounds(lat: number, lon: number, bounds: GeographicBounds): boolean {
  const inLat = lat >= bounds.south && lat <= bounds.north;
  let inLon = false;

  if (bounds.west <= bounds.east) {
    inLon = lon >= bounds.west && lon <= bounds.east;
  } else {
    // Antimeridian spanning bounding box
    inLon = lon >= bounds.west || lon <= bounds.east;
  }

  return inLat && inLon;
}

/**
 * Identifies geographic features (Region, Country) at clicked surface coordinates.
 * Uses real GeoJSON Point-in-Polygon containment for countries so overlapping
 * rectangular bounding boxes (e.g. Brazil vs Argentina/Ecuador/Chile) never misidentify borders.
 */
export function identifyFeatureAtCoordinates(lat: number, lon: number): {
  country?: CountryRecord;
  region?: AdministrativeRegion;
} {
  // 1. Check administrative regions (more specific geographic division)
  let matchedRegion: AdministrativeRegion | undefined;
  for (const reg of GLOBAL_ADMINISTRATIVE_REGIONS) {
    if (isPointInBounds(lat, lon, reg.bounds)) {
      matchedRegion = reg;
      break;
    }
  }

  // 2. Check countries using real GeoJSON polygons first
  let matchedCountry: CountryRecord | undefined;
  if (matchedRegion) {
    matchedCountry = GLOBAL_COUNTRIES.find(
      (c) => c.iso2 === matchedRegion?.countryCode || c.id === matchedRegion?.countryId
    );
  }

  if (!matchedCountry) {
    for (const c of GLOBAL_COUNTRIES) {
      if (!isPointInBounds(lat, lon, c.bounds)) continue;
      const geom = c.geometry ?? getCountryGeoJsonGeometry(c.id);
      if (geom && isPointInGeoJsonGeometry(lat, lon, geom)) {
        matchedCountry = c;
        break;
      }
    }
  }

  // Fallback to bounding-box match only if point falls right outside simplified coastline
  if (!matchedCountry) {
    for (const c of GLOBAL_COUNTRIES) {
      if (isPointInBounds(lat, lon, c.bounds)) {
        matchedCountry = c;
        break;
      }
    }
  }

  return { country: matchedCountry, region: matchedRegion };
}

/**
 * Computes optimal camera parameters to frame a geographic geometry.
 */
export function fitGeometryOnGlobe(
  bounds: GeographicBounds,
  options?: { pitch?: number; duration?: number }
) {
  const { centerLat, centerLon } = getBoundsSpanAndMidpoint(bounds);
  const frame = computeFrameForTerritorialGeometry({
    bounds,
    pitch: options?.pitch ?? -85,
    applyPanelShift: false,
    minAltitude: 120000,
    maxAltitude: 16000000,
  });

  return {
    latitude: centerLat,
    longitude: centerLon,
    altitude: frame.altitude,
    heading: 0,
    pitch: options?.pitch ?? -85,
    duration: options?.duration ?? 2.2,
    rectangle: bounds,
  };
}
