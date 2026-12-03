/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  CameraNavigationService,
  CATEGORY_ZOOM_ALTITUDES,
  validateWgs84Coordinates,
} from '@/core/services/cameraNavigationService';
import { safeToDegrees, safeToRadians, isValidCoordinate } from '@/geo-engine/cesium-adapter/cesiumMathUtils';
import { useExplorerStore } from '@/stores/explorerStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { useMarkerStore } from '@/stores/useMarkerStore';

describe('ATLAS EARTH — Precision Navigation, Global Location Markers & Cesium Rendering Stability', () => {
  beforeEach(() => {
    useExplorerStore.getState().clearFlyTo();
    useGeographicSelectionStore.getState().clearAllSelections();
    useMarkerStore.setState({ markers: [], activeFocusedMarkerId: null });
  });

  // =========================================================================
  // 1. CESIUM RENDERING STABILITY: SAFE CONVERSIONS & INVALID TELEMETRY RESILIENCE
  // =========================================================================
  describe('1. Cesium Rendering Stability & Safe Conversions', () => {
    it('safeToDegrees converts valid radians without throwing', () => {
      expect(safeToDegrees(0)).toBe(0);
      expect(safeToDegrees(Math.PI)).toBeCloseTo(180, 4);
      expect(safeToDegrees(Math.PI / 2)).toBeCloseTo(90, 4);
      expect(safeToDegrees(-Math.PI / 2)).toBeCloseTo(-90, 4);
    });

    it('safeToDegrees guards against undefined, null, NaN, and Infinity without DeveloperError: radians is required', () => {
      // These would cause Cesium.Math.toDegrees to throw DeveloperError: radians is required
      expect(() => safeToDegrees(undefined as any)).not.toThrow();
      expect(safeToDegrees(undefined as any, 0)).toBe(0);

      expect(() => safeToDegrees(null as any)).not.toThrow();
      expect(safeToDegrees(null as any, -90)).toBe(-90);

      expect(safeToDegrees(NaN, 0)).toBe(0);
      expect(safeToDegrees(NaN, 45)).toBe(45);

      expect(safeToDegrees(Infinity, 0)).toBe(0);
      expect(safeToDegrees(-Infinity, 0)).toBe(0);
      expect(safeToDegrees('not-a-number' as any, 0)).toBe(0);
    });

    it('safeToRadians guards against undefined, null, NaN, and Infinity', () => {
      expect(safeToRadians(180)).toBeCloseTo(Math.PI, 4);
      expect(() => safeToRadians(undefined as any)).not.toThrow();
      expect(safeToRadians(undefined as any, 0)).toBe(0);
      expect(safeToRadians(NaN, -1.5)).toBe(-1.5);
      expect(safeToRadians(Infinity, 0)).toBe(0);
    });

    it('validates WGS84 geographic coordinate boundaries correctly', () => {
      expect(isValidCoordinate(0, 0)).toBe(true);
      expect(isValidCoordinate(-12.9777, -38.5016)).toBe(true);
      expect(isValidCoordinate(35.6762, 139.6503)).toBe(true);
      expect(isValidCoordinate(90, 180)).toBe(true);
      expect(isValidCoordinate(-90, -180)).toBe(true);

      // Out of bounds
      expect(isValidCoordinate(91, 0)).toBe(false);
      expect(isValidCoordinate(-91, 0)).toBe(false);
      expect(isValidCoordinate(0, 181)).toBe(false);
      expect(isValidCoordinate(0, -181)).toBe(false);
      expect(isValidCoordinate(NaN, 0)).toBe(false);
      expect(isValidCoordinate(undefined, null)).toBe(false);
    });
  });

  // =========================================================================
  // 2. UNIVERSAL PRECISE NAVIGATION — CATEGORY-SPECIFIC ZOOM ALTITUDES
  // =========================================================================
  describe('2. Universal Precision Navigation & Zoom Profiles', () => {
    it('defines standard zoom altitude profiles according to geographic taxonomy', () => {
      expect(CATEGORY_ZOOM_ALTITUDES.city).toBe(18000); // 18 km
      expect(CATEGORY_ZOOM_ALTITUDES.district).toBe(5000); // 5 km
      expect(CATEGORY_ZOOM_ALTITUDES.seismic).toBe(15000); // 15 km
      expect(CATEGORY_ZOOM_ALTITUDES.earthquake).toBe(15000); // 15 km
      expect(CATEGORY_ZOOM_ALTITUDES.wildfire).toBe(20000); // 20 km
      expect(CATEGORY_ZOOM_ALTITUDES.mountain).toBe(15000); // 15 km
      expect(CATEGORY_ZOOM_ALTITUDES.airport).toBe(8000); // 8 km
      expect(CATEGORY_ZOOM_ALTITUDES.free_coordinate).toBe(10000); // 10 km
      expect(CATEGORY_ZOOM_ALTITUDES.weather).toBe(25000); // 25 km
      expect(CATEGORY_ZOOM_ALTITUDES.satellite).toBe(500000); // 500 km
      expect(CATEGORY_ZOOM_ALTITUDES.saved_location).toBe(12000); // 12 km
    });

    it('Scenario 1 — Salvador, Brazil: flies to exact coordinates with city zoom altitude (~18,000m)', () => {
      const salvadorTarget = {
        id: 'city_salvador_br',
        name: 'Salvador',
        displayName: 'Salvador, Bahia, Brazil',
        latitude: -12.9777,
        longitude: -38.5016,
        category: 'city',
      };

      const result = CameraNavigationService.flyToExactLocation(salvadorTarget);

      expect(result.success).toBe(true);
      expect(result.latitude).toBeCloseTo(-12.9777, 4);
      expect(result.longitude).toBeCloseTo(-38.5016, 4);
      expect(result.altitude).toBe(18000);
      expect(result.pitch).toBe(-60);

      // Verify active FlyTo dispatched to explorer store
      const flyTo = useExplorerStore.getState().activeFlyTo;
      expect(flyTo).not.toBeNull();
      expect(flyTo?.latitude).toBeCloseTo(-12.9777, 4);
      expect(flyTo?.longitude).toBeCloseTo(-38.5016, 4);
      expect(flyTo?.altitude).toBe(18000);

      // Verify persistent selection marker placed at exact coordinate
      const marker = useGeographicSelectionStore.getState().selectedLocationMarker;
      expect(marker).not.toBeNull();
      expect(marker?.name).toBe('Salvador');
      expect(marker?.latitude).toBeCloseTo(-12.9777, 4);
      expect(marker?.longitude).toBeCloseTo(-38.5016, 4);
    });

    it('Scenario 2 — Tokyo, Japan: flies to exact coordinates with city zoom altitude (~18,000m)', () => {
      const tokyoTarget = {
        id: 'city_tokyo_jp',
        name: 'Tokyo',
        displayName: 'Tokyo, Japan',
        latitude: 35.6762,
        longitude: 139.6503,
        category: 'city',
      };

      const result = CameraNavigationService.flyToCity(tokyoTarget);

      expect(result.success).toBe(true);
      expect(result.latitude).toBeCloseTo(35.6762, 4);
      expect(result.longitude).toBeCloseTo(139.6503, 4);
      expect(result.altitude).toBe(18000);

      const flyTo = useExplorerStore.getState().activeFlyTo;
      expect(flyTo?.latitude).toBeCloseTo(35.6762, 4);
      expect(flyTo?.longitude).toBeCloseTo(139.6503, 4);
      expect(flyTo?.altitude).toBe(18000);
    });

    it('Scenario 3 — Paris, France: flies to exact coordinates with city zoom altitude (~18,000m)', () => {
      const parisTarget = {
        id: 'city_paris_fr',
        name: 'Paris',
        displayName: 'Paris, Île-de-France, France',
        latitude: 48.8566,
        longitude: 2.3522,
        category: 'city',
      };

      const result = CameraNavigationService.flyToCity(parisTarget);

      expect(result.success).toBe(true);
      expect(result.latitude).toBeCloseTo(48.8566, 4);
      expect(result.longitude).toBeCloseTo(2.3522, 4);
      expect(result.altitude).toBe(18000);

      const flyTo = useExplorerStore.getState().activeFlyTo;
      expect(flyTo?.latitude).toBeCloseTo(48.8566, 4);
      expect(flyTo?.longitude).toBeCloseTo(2.3522, 4);
      expect(flyTo?.altitude).toBe(18000);
    });

    it('Scenario 4 — Free coordinate (0, 0) / Null Island: valid 0 coordinates are not rejected', () => {
      const nullIsland = {
        latitude: 0,
        longitude: 0,
        category: 'free_coordinate',
      };

      const result = CameraNavigationService.flyToExactLocation(nullIsland);

      expect(result.success).toBe(true);
      expect(result.latitude).toBe(0);
      expect(result.longitude).toBe(0);
      expect(result.altitude).toBe(10000);

      const flyTo = useExplorerStore.getState().activeFlyTo;
      expect(flyTo?.latitude).toBe(0);
      expect(flyTo?.longitude).toBe(0);
      expect(flyTo?.altitude).toBe(10000);

      const marker = useGeographicSelectionStore.getState().selectedLocationMarker;
      expect(marker).not.toBeNull();
      expect(marker?.latitude).toBe(0);
      expect(marker?.longitude).toBe(0);
    });

    it('Scenario 5 — USGS Seismic Event: navigates to exact epicenter at ~15,000m altitude', () => {
      const earthquakeTarget = {
        id: 'usgs_nc73948291',
        name: 'M 6.4 - 15 km SW of Ferndale, CA',
        latitude: 40.525,
        longitude: -124.423,
        category: 'earthquakes',
        properties: { magnitude: 6.4, depthKm: 17.9 },
      };

      const result = CameraNavigationService.flyToExactLocation(earthquakeTarget);

      expect(result.success).toBe(true);
      expect(result.latitude).toBe(40.525);
      expect(result.longitude).toBe(-124.423);
      expect(result.altitude).toBe(15000);

      const marker = useGeographicSelectionStore.getState().selectedLocationMarker;
      expect(marker?.color).toBe('#EF5350'); // Red/rose for earthquake
      expect(marker?.name).toContain('M 6.4');
    });

    it('Scenario 6 — Weather Station Point: navigates to station coordinate at ~25,000m with sky-blue marker', () => {
      const weatherTarget = {
        id: 'weather_station_reykjavik',
        name: 'Reykjavik Meteorological Station',
        latitude: 64.1466,
        longitude: -21.9426,
        category: 'weather',
      };

      const result = CameraNavigationService.flyToExactLocation(weatherTarget);

      expect(result.success).toBe(true);
      expect(result.latitude).toBeCloseTo(64.1466, 4);
      expect(result.longitude).toBeCloseTo(-21.9426, 4);
      expect(result.altitude).toBe(25000);

      const marker = useGeographicSelectionStore.getState().selectedLocationMarker;
      expect(marker?.color).toBe('#38BDF8');
      expect(marker?.category).toBe('weather');
    });

    it('Scenario 7 — Satellite / ISS Position: navigates to sub-satellite coordinate with high-orbit altitude (~500,000m)', () => {
      const issTarget = {
        id: 'iss_pass',
        name: 'ISS Sub-Satellite (420 km)',
        latitude: -23.5505,
        longitude: -46.6333,
        altitude: 500000,
        category: 'satellite',
      };

      const result = CameraNavigationService.flyToExactLocation(issTarget);

      expect(result.success).toBe(true);
      expect(result.latitude).toBeCloseTo(-23.5505, 4);
      expect(result.longitude).toBeCloseTo(-46.6333, 4);
      expect(result.altitude).toBe(500000);
      expect(result.pitch).toBe(-80);

      const marker = useGeographicSelectionStore.getState().selectedLocationMarker;
      expect(marker?.color).toBe('#36D6E8');
      expect(marker?.category).toBe('satellite');
    });

    it('rejects invalid or NaN coordinates cleanly without throwing', () => {
      const invalidTarget = {
        latitude: NaN,
        longitude: 100,
        category: 'city',
      };

      const result = CameraNavigationService.flyToExactLocation(invalidTarget);
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();

      const outOfBoundsTarget = {
        latitude: 120, // > 90
        longitude: 0,
        category: 'city',
      };

      const oobResult = CameraNavigationService.flyToExactLocation(outOfBoundsTarget);
      expect(oobResult.success).toBe(false);
      expect(oobResult.error).toContain('Latitude out of range');
    });
  });

  // =========================================================================
  // 3. PERSISTENT SELECTION MARKERS & JOURNAL MARKER PRESERVATION
  // =========================================================================
  describe('3. Persistent Selection Markers & Journal Markers Isolation', () => {
    it('Scenario 8 & 10 — Selecting a new location replaces the active selection marker without accumulating', () => {
      // 1. Select first location (Tokyo)
      CameraNavigationService.flyToExactLocation({
        id: 'loc_1',
        name: 'Tokyo',
        latitude: 35.6762,
        longitude: 139.6503,
        category: 'city',
      });

      let marker = useGeographicSelectionStore.getState().selectedLocationMarker;
      expect(marker?.name).toBe('Tokyo');
      expect(marker?.latitude).toBeCloseTo(35.6762, 4);

      // 2. Select second location (Paris)
      CameraNavigationService.flyToExactLocation({
        id: 'loc_2',
        name: 'Paris',
        latitude: 48.8566,
        longitude: 2.3522,
        category: 'city',
      });

      marker = useGeographicSelectionStore.getState().selectedLocationMarker;
      expect(marker?.name).toBe('Paris');
      expect(marker?.latitude).toBeCloseTo(48.8566, 4);
    });

    it('Scenario 8 — Navigating to a saved location preserves all persistent journal markers in useMarkerStore', () => {
      // Seed two saved locations into useMarkerStore
      useMarkerStore.getState().addMarker({
        id: 'saved_1',
        label: 'Field Station Alpha',
        category: 'saved_location',
        latitude: -14.235,
        longitude: -51.9253,
        visible: true,
        isTemporary: false,
      });

      useMarkerStore.getState().addMarker({
        id: 'saved_2',
        label: 'Field Station Beta',
        category: 'saved_location',
        latitude: 37.7749,
        longitude: -122.4194,
        visible: true,
        isTemporary: false,
      });

      expect(useMarkerStore.getState().markers).toHaveLength(2);

      // Navigate to saved bookmark
      CameraNavigationService.flyToExactLocation({
        id: 'saved_1',
        name: 'Field Station Alpha',
        latitude: -14.235,
        longitude: -51.9253,
        category: 'saved_location',
      });

      // Both journal bookmarks must still exist in marker store
      const markersAfterNav = useMarkerStore.getState().markers;
      expect(markersAfterNav).toHaveLength(2);
      expect(markersAfterNav.some((m) => m.id === 'saved_1')).toBe(true);
      expect(markersAfterNav.some((m) => m.id === 'saved_2')).toBe(true);

      // And selection marker reflects the active target
      const selectionMarker = useGeographicSelectionStore.getState().selectedLocationMarker;
      expect(selectionMarker?.name).toBe('Field Station Alpha');
    });

    it('clearAllSelections resets active selection marker cleanly without wiping saved markers', () => {
      useMarkerStore.getState().addMarker({
        id: 'saved_persistent',
        label: 'Eternal Study Site',
        category: 'saved_location',
        latitude: 10,
        longitude: 20,
        visible: true,
        isTemporary: false,
      });

      CameraNavigationService.flyToExactLocation({
        id: 'temp_active',
        name: 'Temporary Point',
        latitude: 12,
        longitude: 34,
        category: 'city',
      });

      expect(useGeographicSelectionStore.getState().selectedLocationMarker).not.toBeNull();

      // Clear all active UI selections
      useGeographicSelectionStore.getState().clearAllSelections();

      expect(useGeographicSelectionStore.getState().selectedLocationMarker).toBeNull();
      // Saved markers remain untouched
      expect(useMarkerStore.getState().markers).toHaveLength(1);
      expect(useMarkerStore.getState().markers[0].id).toBe('saved_persistent');
    });
  });
});
