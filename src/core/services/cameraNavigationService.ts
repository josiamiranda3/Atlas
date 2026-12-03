import { useExplorerStore } from '@/stores/explorerStore';
import { GeographicBounds, CountryRecord, GeoLocation } from '@/types/geospatial';
import { AdministrativeRegion, getAdministrativeRegionByCode } from '@/data-access/geography/administrativeDataset';
import { useGeographicSelectionStore, ActiveSelectionMarker } from '@/stores/useGeographicSelectionStore';
import {
  getCountryByCode,
  fitCountryOnGlobe,
  calculateCameraDestinationForBounds,
} from './countryBoundsService';
import { GeographicSearchResult } from '@/types/search';
import { formatCoordinates } from '@/core/utilities/geodesic';
import { OrbitalObject } from '@/data-access/space/issAdapter';

/**
 * Standard altitude dictionary for universal precision navigation across all modules.
 * Values in meters above ellipsoid.
 */
export const CATEGORY_ZOOM_ALTITUDES: Record<string, number> = {
  // Global & Continental
  continent: 12000000,
  country: 3000000,
  region: 180000,
  state: 180000,
  province: 180000,
  department: 150000,
  administrative: 150000,

  // Urban & Populated Centers (Exact Coordinates)
  city: 18000,        // 18 km
  capital: 18000,     // 18 km
  town: 12000,        // 12 km
  village: 8000,      // 8 km
  district: 5000,     // 5 km
  suburb: 5000,       // 5 km
  neighborhood: 5000, // 5 km
  street: 1500,       // 1.5 km
  address: 1500,      // 1.5 km

  // Natural & Physical Features
  mountain: 15000,    // 15 km
  peak: 15000,        // 15 km
  volcano: 15000,     // 15 km
  volcanoes: 15000,   // 15 km
  river: 35000,       // 35 km
  lake: 40000,        // 40 km
  desert: 120000,     // 120 km
  ocean_trench: 80000,// 80 km
  trench: 80000,      // 80 km
  basin: 250000,      // 250 km

  // Environmental & Natural Events
  earthquake: 15000,  // 15 km
  earthquakes: 15000, // 15 km
  seismic: 15000,     // 15 km
  wildfire: 20000,    // 20 km
  wildfires: 20000,   // 20 km
  fire: 20000,        // 20 km
  severe_storm: 350000,// 350 km
  severeStorms: 350000,// 350 km
  storm: 350000,      // 350 km

  // Infrastructure & Logistics
  airport: 8000,      // 8 km
  port: 10000,        // 10 km

  // Orbital & High Altitude
  satellite: 500000,  // 500 km
  iss: 500000,        // 500 km

  // Point Selections, Weather & User Markers
  weather: 25000,         // 25 km
  saved_location: 12000,  // 12 km
  custom_marker: 10000,   // 10 km
  free_coordinate: 10000, // 10 km
  coordinate: 10000,      // 10 km
  search_result: 18000,   // 18 km
  default: 25000,         // 25 km
};

export interface PreciseLocationTarget {
  id?: string;
  name?: string;
  displayName?: string;
  latitude: number;
  longitude: number;
  altitude?: number;
  category?: string;
  color?: string;
  bounds?: GeographicBounds;
  properties?: Record<string, unknown>;
  heading?: number;
  pitch?: number;
  roll?: number;
  duration?: number;
}

export interface FlyToExactOptions {
  altitude?: number;
  pitch?: number;
  heading?: number;
  duration?: number;
  showMarker?: boolean;
  markerColor?: string;
  category?: string;
}

export interface PreciseNavigationResult {
  success: boolean;
  latitude: number;
  longitude: number;
  altitude: number;
  pitch: number;
  heading: number;
  duration: number;
  category: string;
  markerId?: string;
  error?: string;
}

/**
 * Validates whether latitude and longitude are valid finite WGS84 geographic numbers.
 */
export function validateWgs84Coordinates(
  lat: unknown,
  lon: unknown
): { valid: boolean; latitude: number; longitude: number; error?: string } {
  if (typeof lat !== 'number' || !Number.isFinite(lat) || typeof lon !== 'number' || !Number.isFinite(lon)) {
    return { valid: false, latitude: 0, longitude: 0, error: 'Coordinates must be valid finite numbers' };
  }
  if (lat < -90 || lat > 90) {
    return { valid: false, latitude: lat, longitude: lon, error: `Latitude out of range [-90, 90]: ${lat}` };
  }
  if (lon < -180 || lon > 180) {
    return { valid: false, latitude: lat, longitude: lon, error: `Longitude out of range [-180, 180]: ${lon}` };
  }
  return { valid: true, latitude: lat, longitude: lon };
}

export class CameraNavigationService {
  /**
   * Universal precise navigation method.
   * Directs the Cesium camera to the exact coordinates with a category-tailored zoom altitude
   * and registers the persistent visual selection marker.
   */
  static flyToExactLocation(
    target: PreciseLocationTarget,
    options?: FlyToExactOptions
  ): PreciseNavigationResult {
    const validation = validateWgs84Coordinates(target.latitude, target.longitude);
    if (!validation.valid) {
      console.warn(`[CameraNavigationService] Invalid navigation target: ${validation.error}`, target);
      return {
        success: false,
        latitude: target.latitude ?? 0,
        longitude: target.longitude ?? 0,
        altitude: 0,
        pitch: -60,
        heading: 0,
        duration: 0,
        category: target.category || 'unknown',
        error: validation.error,
      };
    }

    const categoryKey = (options?.category || target.category || 'default').toLowerCase();
    const altitude =
      options?.altitude ??
      target.altitude ??
      CATEGORY_ZOOM_ALTITUDES[categoryKey] ??
      CATEGORY_ZOOM_ALTITUDES.default;

    // Default pitch angles:
    // Countries and continents: nadir (-85° to -90°)
    // Administrative regions: -80°
    // Cities, towns, districts, events, points: Precision Nadir (-90°) or 3D Tilted Oblique (-60°)
    const orientationMode = useExplorerStore.getState().viewOrientationMode;
    let defaultPitch = orientationMode === 'precision' ? -90 : -60;
    if (categoryKey === 'country' || categoryKey === 'continent') {
      defaultPitch = -85;
    } else if (categoryKey === 'region' || categoryKey === 'state' || categoryKey === 'province' || categoryKey === 'administrative') {
      defaultPitch = -80;
    } else if (categoryKey === 'satellite' || categoryKey === 'iss') {
      defaultPitch = -80;
    }

    const pitch = options?.pitch ?? target.pitch ?? defaultPitch;
    const heading = options?.heading ?? target.heading ?? 0;
    const duration = options?.duration ?? target.duration ?? 2.0;

    // Handle large bounded territories (countries, continents) when bounds framing is specifically requested
    if ((categoryKey === 'country' || categoryKey === 'continent') && target.bounds) {
      useExplorerStore.getState().flyToBounds(target.bounds, { pitch, duration });
    } else {
      // Direct point navigation to exact coordinates
      useExplorerStore.getState().flyTo(
        validation.latitude,
        validation.longitude,
        altitude,
        heading,
        pitch,
        duration,
        0,
        false
      );
    }

    // Set or update the single persistent selection marker on the globe (unless explicitly disabled)
    let markerId: string | undefined;
    if (options?.showMarker !== false) {
      markerId = target.id || `marker_${Date.now()}`;
      const markerName = target.name || target.displayName || 'Selected Location';
      const color =
        options?.markerColor ||
        (target.properties?.color as string) ||
        (categoryKey === 'weather'
          ? '#38BDF8'
          : categoryKey === 'earthquake' || categoryKey === 'earthquakes'
          ? '#EF5350'
          : categoryKey === 'wildfire' || categoryKey === 'wildfires'
          ? '#F5A623'
          : categoryKey === 'saved_location'
          ? '#56D6A0'
          : categoryKey === 'satellite' || categoryKey === 'iss'
          ? '#36D6E8'
          : '#00E5FF');

      const marker: ActiveSelectionMarker = {
        id: markerId,
        name: markerName,
        latitude: validation.latitude,
        longitude: validation.longitude,
        altitude: target.altitude || 0,
        category: categoryKey,
        color,
        formattedCoords: formatCoordinates(validation.latitude, validation.longitude, 'decimal'),
        visible: true,
      };

      useGeographicSelectionStore.getState().setSelectedLocationMarker(marker);
    }

    return {
      success: true,
      latitude: validation.latitude,
      longitude: validation.longitude,
      altitude,
      pitch,
      heading,
      duration,
      category: categoryKey,
      markerId,
    };
  }

  /**
   * Smoothly navigates camera to a country by framing its real territorial geometry
   * proportionally within the unobstructed viewport. Both initial country selection and
   * "Fit Country Bounds" execute this single centralized method.
   */
  static flyToCountry(countryOrCode: CountryRecord | string, options?: { pitch?: number; duration?: number }) {
    const country = typeof countryOrCode === 'string' ? getCountryByCode(countryOrCode) : countryOrCode;
    if (!country) return;

    const frame = fitCountryOnGlobe(country, {
      pitch: options?.pitch ?? -85,
    });

    useExplorerStore.getState().flyToBounds(country.bounds, {
      pitch: options?.pitch ?? frame.pitch,
      duration: options?.duration ?? 2.2,
      latitude: frame.latitude,
      longitude: frame.longitude,
      altitude: frame.altitude,
    });
    return frame;
  }

  /**
   * Navigates camera to an administrative region (state, province, department) by framing its bounds.
   */
  static flyToRegion(regionOrCode: AdministrativeRegion | string, options?: { pitch?: number; duration?: number }) {
    const region = typeof regionOrCode === 'string' ? getAdministrativeRegionByCode(regionOrCode) : regionOrCode;
    if (!region) return;

    const frame = calculateCameraDestinationForBounds(region.bounds, {
      pitch: options?.pitch ?? -80,
    });

    useExplorerStore.getState().flyToBounds(region.bounds, {
      pitch: options?.pitch ?? frame.pitch,
      duration: options?.duration ?? 2.0,
      latitude: frame.latitude,
      longitude: frame.longitude,
      altitude: frame.altitude,
    });
    return frame;
  }

  /**
   * Navigates camera to a specific city or populated locality.
   * Uses exact point navigation at urban zoom (~18,000m) instead of zooming out to wide bounds.
   */
  static flyToCity(
    city: GeographicSearchResult | { latitude: number; longitude: number; altitude?: number; name?: string; bounds?: GeographicBounds },
    options?: { pitch?: number; duration?: number }
  ) {
    useGeographicSelectionStore.setState({
      selectedContinent: null,
      selectedCountry: null,
      selectedRegion: null,
    });

    return CameraNavigationService.flyToExactLocation(
      {
        id: (city as GeographicSearchResult).id || `city_${city.latitude}_${city.longitude}`,
        name: (city as GeographicSearchResult).name || (city as { name?: string }).name || 'City',
        displayName: (city as GeographicSearchResult).displayName,
        latitude: city.latitude,
        longitude: city.longitude,
        altitude: city.altitude,
        category: 'city',
      },
      {
        altitude: city.altitude || CATEGORY_ZOOM_ALTITUDES.city,
        pitch: options?.pitch ?? -60,
        duration: options?.duration ?? 2.0,
      }
    );
  }

  /**
   * Navigates camera to direct geographic coordinates.
   */
  static flyToCoordinates(
    latitude: number,
    longitude: number,
    altitude: number = 10000,
    options?: { pitch?: number; duration?: number; label?: string }
  ) {
    return CameraNavigationService.flyToExactLocation(
      {
        id: `coord_${latitude}_${longitude}`,
        name: options?.label || formatCoordinates(latitude, longitude, 'decimal'),
        latitude,
        longitude,
        altitude,
        category: 'free_coordinate',
      },
      {
        altitude: altitude || CATEGORY_ZOOM_ALTITUDES.free_coordinate,
        pitch: options?.pitch ?? -60,
        duration: options?.duration ?? 2.0,
      }
    );
  }

  /**
   * Navigates camera to a verified natural or geographic feature.
   */
  static flyToFeature(feature: GeoLocation, options?: { pitch?: number; duration?: number }) {
    return CameraNavigationService.flyToExactLocation(
      {
        id: feature.id,
        name: feature.name,
        displayName: feature.displayName,
        latitude: feature.latitude,
        longitude: feature.longitude,
        altitude: feature.altitude,
        category: feature.category || 'default',
        bounds: feature.bounds,
      },
      {
        pitch: options?.pitch ?? -60,
        duration: options?.duration ?? 2.0,
      }
    );
  }

  /**
   * Dedicated Orbital Camera Targeting.
   * Focuses directly on the 3D orbital object at its actual altitude in space (ORBITAL_POSITION),
   * providing an oblique angle that displays the satellite in orbit with the Earth globe visible beneath.
   */
  static focusOrbitalObject(
    object: OrbitalObject,
    options?: { range?: number; pitch?: number; heading?: number; duration?: number }
  ) {
    const targetAltitudeMeters = (object.altitudeKm || 420) * 1000;
    const range = options?.range ?? 350000; // 350 km camera viewing distance
    const pitch = options?.pitch ?? -30;   // 30° oblique view showing Earth beneath
    const heading = options?.heading ?? 0;
    const duration = options?.duration ?? 2.2;

    useExplorerStore.getState().flyTo(
      object.latitude,
      object.longitude,
      range,
      heading,
      pitch,
      duration,
      targetAltitudeMeters,
      true
    );

    useGeographicSelectionStore.getState().setSelectedLocationMarker({
      id: object.id,
      name: object.name,
      latitude: object.latitude,
      longitude: object.longitude,
      altitude: targetAltitudeMeters,
      category: 'satellite',
      color: '#36D6E8',
      formattedCoords: `ORBIT: ${object.altitudeKm} km | SUB: ${object.latitude.toFixed(2)}°, ${object.longitude.toFixed(2)}°`,
      visible: true,
    });

    return {
      success: true,
      orbitalPosition: {
        latitude: object.latitude,
        longitude: object.longitude,
        altitudeMeters: targetAltitudeMeters,
      },
      subSatellitePoint: {
        latitude: object.latitude,
        longitude: object.longitude,
        altitudeMeters: 0,
      },
      range,
      pitch,
    };
  }

  /**
   * Navigates to the sub-satellite ground projection on Earth's surface directly beneath the satellite (SUBSATELLITE_POINT).
   */
  static flyToSubSatellitePoint(
    object: OrbitalObject,
    options?: { altitude?: number; pitch?: number; heading?: number; duration?: number }
  ) {
    return CameraNavigationService.flyToExactLocation(
      {
        id: `${object.id}_subsatellite`,
        name: `${object.name} (Sub-Satellite Point)`,
        latitude: object.latitude,
        longitude: object.longitude,
        altitude: options?.altitude ?? 500000,
        category: 'satellite',
        color: '#38BDF8',
      },
      {
        altitude: options?.altitude ?? 500000,
        pitch: options?.pitch ?? -80,
        duration: options?.duration ?? 2.0,
      }
    );
  }

  /**
   * Fits camera to exact geographic bounds.
   */
  static fitGeometryBounds(bounds: GeographicBounds, options?: { pitch?: number; duration?: number }) {
    const frame = calculateCameraDestinationForBounds(bounds, {
      pitch: options?.pitch ?? -85,
    });
    useExplorerStore.getState().flyToBounds(bounds, {
      pitch: options?.pitch ?? frame.pitch,
      duration: options?.duration ?? 2.2,
      latitude: frame.latitude,
      longitude: frame.longitude,
      altitude: frame.altitude,
    });
    return frame;
  }
}
