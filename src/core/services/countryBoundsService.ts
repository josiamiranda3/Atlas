import type * as GeoJSON from 'geojson';
import { CountryRecord, GeographicBounds } from '@/types/geospatial';
import { GLOBAL_COUNTRIES } from '@/data-access/geography/countryDataset';
import { getCountryGeoJsonGeometry } from '@/data-access/geography/countryGeometries';
import {
  computeFrameForTerritorialGeometry,
  normalizeLongitude,
} from './territorialGeometryUtils';

export interface CameraFittingResult {
  latitude: number;
  longitude: number;
  altitude: number;
  heading: number;
  pitch: number;
  rectangle: GeographicBounds;
}

/**
 * Finds a country by unique ID, ISO-2, or ISO-3 code.
 */
export function getCountryByCode(code: string): CountryRecord | undefined {
  if (!code) return undefined;
  const clean = code.toUpperCase().trim();
  return GLOBAL_COUNTRIES.find(
    (c) => c.iso2 === clean || c.iso3 === clean || c.id === code.toLowerCase().trim()
  );
}

/**
 * Returns bounds with safety margin to prevent border clipping,
 * preserving antimeridian-crossing longitudinal intervals (west > east).
 */
export function expandBoundsWithPadding(
  bounds: GeographicBounds,
  paddingRatio: number = 0.15
): GeographicBounds {
  const isAntimeridian = bounds.east < bounds.west;
  const dLat = Math.abs(bounds.north - bounds.south);
  const dLon = isAntimeridian ? 360 + bounds.east - bounds.west : bounds.east - bounds.west;

  const latPad = dLat * paddingRatio;
  const lonPad = dLon * paddingRatio;

  let west: number;
  let east: number;

  if (isAntimeridian) {
    west = normalizeLongitude(bounds.west - lonPad);
    east = normalizeLongitude(bounds.east + lonPad);
  } else if (dLon + 2 * lonPad >= 360) {
    west = -180;
    east = 180;
  } else {
    west = Math.max(-180, bounds.west - lonPad);
    east = Math.min(180, bounds.east + lonPad);
  }

  return {
    west,
    south: Math.max(-85, bounds.south - latPad),
    east,
    north: Math.min(85, bounds.north + latPad),
  };
}

/**
 * Calculates optimal Cesium camera positioning and bounding rectangle for a territory.
 * Uses real GeoJSON geometry when available and accounts for viewport dimensions,
 * Cesium PerspectiveFrustum FOV, and open left/right UI panels.
 */
export function calculateCameraDestinationForBounds(
  bounds: GeographicBounds,
  options: {
    viewportWidth?: number;
    viewportHeight?: number;
    panelWidth?: number;
    isPanelOpen?: boolean;
    isLeftPanelOpen?: boolean;
    isRightPanelOpen?: boolean;
    leftPanelWidth?: number;
    rightPanelWidth?: number;
    pitch?: number;
    geometry?: GeoJSON.Geometry | null;
    fillRatio?: number;
  } = {}
): CameraFittingResult {
  const frame = computeFrameForTerritorialGeometry({
    bounds,
    geometry: options.geometry,
    viewportWidth: options.viewportWidth,
    viewportHeight: options.viewportHeight,
    isLeftPanelOpen: options.isLeftPanelOpen ?? options.isPanelOpen,
    isRightPanelOpen: options.isRightPanelOpen,
    leftPanelWidth: options.leftPanelWidth ?? options.panelWidth,
    rightPanelWidth: options.rightPanelWidth,
    pitch: options.pitch ?? -85,
    fillRatio: options.fillRatio ?? 0.84,
    minAltitude: 120000,
    maxAltitude: 16000000,
    applyPanelShift: true,
  });

  const paddedRectangle = expandBoundsWithPadding(bounds, 0.12);

  return {
    latitude: frame.latitude,
    longitude: frame.longitude,
    altitude: frame.altitude,
    heading: frame.heading,
    pitch: frame.pitch,
    rectangle: paddedRectangle,
  };
}

/**
 * Computes camera altitude in meters for framing a bounding box.
 */
export function calculateCameraAltitudeForBounds(bounds: GeographicBounds): number {
  return calculateCameraDestinationForBounds(bounds).altitude;
}

/**
 * Fits a country onto the Cesium globe using its real territorial GeoJSON polygons
 * (islands, archipelagos, discontinuous regions, high latitudes) and live viewport panels.
 */
export function fitCountryOnGlobe(
  country: CountryRecord,
  options: {
    viewportWidth?: number;
    viewportHeight?: number;
    isPanelOpen?: boolean;
    isLeftPanelOpen?: boolean;
    isRightPanelOpen?: boolean;
    leftPanelWidth?: number;
    rightPanelWidth?: number;
    pitch?: number;
    fillRatio?: number;
  } = {}
): CameraFittingResult {
  const geometry = country.geometry ?? getCountryGeoJsonGeometry(country.id);
  return calculateCameraDestinationForBounds(country.bounds, {
    ...options,
    geometry,
  });
}
