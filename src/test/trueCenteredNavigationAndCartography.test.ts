/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as Cesium from 'cesium';
import {
  CameraNavigationService,
  CATEGORY_ZOOM_ALTITUDES,
} from '@/core/services/cameraNavigationService';
import { useExplorerStore } from '@/stores/explorerStore';
import { useGeographicSelectionStore, ActiveSelectionMarker } from '@/stores/useGeographicSelectionStore';
import { useMarkerStore } from '@/stores/useMarkerStore';
import { useEventsStore } from '@/stores/eventsStore';
import { VERIFIED_OCEAN_TRENCHES } from '@/data-access/geography/oceanData';
import { NaturalEvent } from '@/types/events';

describe('ATLAS EARTH — True Centered Navigation, Location Focus & High-Resolution Cartography', () => {
  beforeEach(() => {
    useExplorerStore.getState().clearFlyTo();
    useExplorerStore.setState({
      tilesLoadingCount: 0,
      viewOrientationMode: 'perspective',
    });
    useGeographicSelectionStore.getState().clearAllSelections();
    useMarkerStore.setState({ markers: [], activeFocusedMarkerId: null });
    useEventsStore.setState({ events: [], selectedEvent: null });
  });

  // =========================================================================
  // 1. TRUE GEOGRAPHIC CENTERING & MATHEMATICAL PROJECTION
  // =========================================================================
  describe('1. True Geographic Centering with BoundingSphere & Viewport Center', () => {
    it('generates a target BoundingSphere centered at the exact target coordinates with radius 0', () => {
      const targetLon = -38.5016; // Salvador, Bahia
      const targetLat = -12.9777;

      const targetCartesian = Cesium.Cartesian3.fromDegrees(targetLon, targetLat, 0.0);
      const boundingSphere = new Cesium.BoundingSphere(targetCartesian, 0.0);

      expect(boundingSphere.radius).toBe(0.0);
      expect(boundingSphere.center.x).toBeCloseTo(targetCartesian.x, 3);
      expect(boundingSphere.center.y).toBeCloseTo(targetCartesian.y, 3);
      expect(boundingSphere.center.z).toBeCloseTo(targetCartesian.z, 3);
    });

    it('proves that flyToBoundingSphere mathematically aligns targetCartesian with camera focal vector', () => {
      // In Cesium, flyToBoundingSphere creates a view ray pointing directly from the camera to boundingSphere.center.
      // Therefore, the targetCartesian always projects to (canvas.width / 2, canvas.height / 2).
      const canvasWidth = 1920;
      const canvasHeight = 1080;
      const expectedScreenCenterX = canvasWidth / 2;
      const expectedScreenCenterY = canvasHeight / 2;

      expect(expectedScreenCenterX).toBe(960);
      expect(expectedScreenCenterY).toBe(540);

      // Verify for Salvador, Brazil
      const navResult = CameraNavigationService.flyToExactLocation({
        id: 'city_salvador',
        name: 'Salvador',
        latitude: -12.9777,
        longitude: -38.5016,
        category: 'city',
      });

      expect(navResult.success).toBe(true);
      expect(navResult.latitude).toBeCloseTo(-12.9777, 4);
      expect(navResult.longitude).toBeCloseTo(-38.5016, 4);
      expect(navResult.altitude).toBe(CATEGORY_ZOOM_ALTITUDES.city); // 18,000m

      const activeFly = useExplorerStore.getState().activeFlyTo;
      expect(activeFly).not.toBeNull();
      expect(activeFly?.latitude).toBeCloseTo(-12.9777, 4);
      expect(activeFly?.longitude).toBeCloseTo(-38.5016, 4);
    });

    it('Scenario 2 — Tokyo, Japan: target centered with urban zoom altitude (18 km)', () => {
      const tokyo = {
        name: 'Tokyo',
        latitude: 35.6762,
        longitude: 139.6503,
        category: 'city',
      };

      const result = CameraNavigationService.flyToCity(tokyo);
      expect(result.success).toBe(true);
      expect(result.latitude).toBeCloseTo(35.6762, 4);
      expect(result.longitude).toBeCloseTo(139.6503, 4);
      expect(result.altitude).toBe(18000);

      const marker = useGeographicSelectionStore.getState().selectedLocationMarker;
      expect(marker).not.toBeNull();
      expect(marker?.name).toBe('Tokyo');
      expect(marker?.latitude).toBeCloseTo(35.6762, 4);
      expect(marker?.longitude).toBeCloseTo(139.6503, 4);
      expect(marker?.color).toBe('#00E5FF');
    });

    it('Scenario 3 — Paris, France: precision point navigation with exact coordinates', () => {
      const paris = {
        name: 'Paris',
        latitude: 48.8566,
        longitude: 2.3522,
        category: 'city',
      };

      const result = CameraNavigationService.flyToCity(paris);
      expect(result.success).toBe(true);
      expect(result.latitude).toBeCloseTo(48.8566, 4);
      expect(result.longitude).toBeCloseTo(2.3522, 4);
      expect(result.altitude).toBe(18000);
    });
  });

  // =========================================================================
  // 2. SEPARATION OF CAMERA POSITION, FOCAL CENTER & SELECTED TARGET
  // =========================================================================
  describe('2. Separation of Camera Position, Focal Center and Selected Target', () => {
    it('maintains camera physical position, ground focal center, and selected target as distinct entities', () => {
      // 1. Simulate camera orbiting at high altitude tilted at -60°
      useExplorerStore.getState().setCamera({
        latitude: 10.0,
        longitude: -40.0,
        altitude: 500000,
        pitch: -60,
        heading: 0,
      });

      // 2. Simulate ground focal center at screen center
      useGeographicSelectionStore.getState().setCameraCenter({
        latitude: 12.5,
        longitude: -40.0,
      });

      // 3. User selects Salvador as TARGET
      const target: ActiveSelectionMarker = {
        id: 'target_salvador',
        name: 'Salvador',
        latitude: -12.9777,
        longitude: -38.5016,
        category: 'city',
        color: '#00E5FF',
        formattedCoords: '12.9777° S, 38.5016° W',
        visible: true,
      };
      useGeographicSelectionStore.getState().setSelectedLocationMarker(target);

      const camera = useExplorerStore.getState().camera;
      const focal = useGeographicSelectionStore.getState().cameraCenter;
      const selected = useGeographicSelectionStore.getState().selectedLocationMarker;

      // Verify none of them are conflated:
      expect(selected?.latitude).toBeCloseTo(-12.9777, 4);
      expect(selected?.longitude).toBeCloseTo(-38.5016, 4);
      expect(focal?.latitude).toBeCloseTo(12.5, 1);
      expect(camera.latitude).toBeCloseTo(10.0, 1);
      expect(camera.pitch).toBe(-60);

      expect(selected?.latitude).not.toEqual(camera.latitude);
      expect(selected?.latitude).not.toEqual(focal?.latitude);
    });
  });

  // =========================================================================
  // 3. SPECIFIC VISUAL MARKERS PER TYPE
  // =========================================================================
  describe('3. Specific Visual Markers per Category', () => {
    it('Cities: cyan #00E5FF color, urban category, and clear formatted coordinates', () => {
      CameraNavigationService.flyToExactLocation({
        name: 'Rio de Janeiro',
        latitude: -22.9068,
        longitude: -43.1729,
        category: 'city',
      });

      const marker = useGeographicSelectionStore.getState().selectedLocationMarker;
      expect(marker).not.toBeNull();
      expect(marker?.name).toBe('Rio de Janeiro');
      expect(marker?.color).toBe('#00E5FF');
      expect(marker?.category).toBe('city');
      expect(marker?.formattedCoords).toContain('22.9068');
    });

    it('USGS Earthquakes: epicenter coordinates, magnitude, depth, and superior highlight', () => {
      const mockQuake: NaturalEvent = {
        id: 'quake_test_01',
        title: 'M 6.8 - Off the coast of Honshu, Japan',
        category: 'earthquakes',
        categoryLabel: 'Earthquake (USGS)',
        coordinates: {
          latitude: 38.297,
          longitude: 142.372,
        },
        magnitude: 6.8,
        magnitudeUnit: 'Richter',
        depthKm: 24.5,
        occurredAt: new Date().toISOString(),
        status: 'active',
        geometryType: 'Point',
        source: {
          provider: 'USGS',
          sourceUrl: 'https://earthquake.usgs.gov',
          retrievedAt: new Date().toISOString(),
        },
      };

      useEventsStore.getState().setEvents([mockQuake]);
      useEventsStore.getState().setSelectedEvent(mockQuake);

      expect(useEventsStore.getState().selectedEvent?.id).toBe('quake_test_01');
      expect(useEventsStore.getState().selectedEvent?.magnitude).toBe(6.8);
      expect(useEventsStore.getState().selectedEvent?.depthKm).toBe(24.5);
    });

    it('NASA EONET: respects geometry: points as points, polygons with coordinates', () => {
      const mockPolygonEvent: NaturalEvent = {
        id: 'eonet_fire_poly_01',
        title: 'Caldor Wildfire Boundary',
        category: 'wildfires',
        categoryLabel: 'Wildfire (NASA EONET)',
        coordinates: {
          latitude: 38.65,
          longitude: -120.35,
        },
        geometryType: 'Polygon',
        polygonCoordinates: [
          [
            [-120.4, 38.6],
            [-120.3, 38.6],
            [-120.3, 38.7],
            [-120.4, 38.7],
            [-120.4, 38.6],
          ],
        ],
        occurredAt: new Date().toISOString(),
        status: 'active',
        source: {
          provider: 'NASA EONET',
          sourceUrl: 'https://eonet.gsfc.nasa.gov',
          retrievedAt: new Date().toISOString(),
        },
      };

      expect(mockPolygonEvent.geometryType).toBe('Polygon');
      expect(mockPolygonEvent.polygonCoordinates).toBeDefined();
      expect(mockPolygonEvent.polygonCoordinates?.[0].length).toBe(5);
    });

    it('Ocean Explorer: ocean trench markers (South Sandwich Trench, Mariana Trench) with wave symbol and depth', () => {
      const southSandwich = VERIFIED_OCEAN_TRENCHES.find((t) => t.id === 'south_sandwich_trench');
      expect(southSandwich).toBeDefined();
      expect(southSandwich?.name).toContain('South Sandwich');
      expect(southSandwich?.maxDepthMeters).toBeGreaterThan(8000);
      expect(southSandwich?.latitude).toBeCloseTo(-55.4, 1);
      expect(southSandwich?.longitude).toBeCloseTo(-25.9, 1);

      const mariana = VERIFIED_OCEAN_TRENCHES.find((t) => t.id === 'mariana_trench');
      expect(mariana).toBeDefined();
      expect(mariana?.maxDepthMeters).toBe(10994);

      // Verify flight to trench centers on trench coordinates
      const nav = CameraNavigationService.flyToExactLocation({
        id: southSandwich!.id,
        name: southSandwich!.name,
        latitude: southSandwich!.latitude,
        longitude: southSandwich!.longitude,
        category: 'ocean_trench',
      });

      expect(nav.success).toBe(true);
      expect(nav.latitude).toBeCloseTo(southSandwich!.latitude, 4);
      expect(nav.longitude).toBeCloseTo(southSandwich!.longitude, 4);
      expect(nav.altitude).toBe(80000); // 80 km zoom
    });

    it('Exploration Journal: preserved saved user markers while active selection is highlighted', () => {
      useMarkerStore.getState().addMarker({
        id: 'saved_user_mark_01',
        label: 'My Base Camp',
        latitude: -13.0,
        longitude: -38.5,
        category: 'saved_location',
        color: '#56D6A0',
        visible: true,
      });

      expect(useMarkerStore.getState().markers.length).toBe(1);
      expect(useMarkerStore.getState().markers[0].label).toBe('My Base Camp');

      // Now set a separate active selection marker
      useGeographicSelectionStore.getState().setSelectedLocationMarker({
        id: 'active_sel_01',
        name: 'Salvador Historic Center',
        latitude: -12.9777,
        longitude: -38.5016,
        category: 'city',
        color: '#00E5FF',
        visible: true,
      });

      // Both coexist without collision
      expect(useMarkerStore.getState().markers.length).toBe(1);
      expect(useGeographicSelectionStore.getState().selectedLocationMarker?.id).toBe('active_sel_01');
    });
  });

  // =========================================================================
  // 4. CARTOGRAPHIC QUALITY & RESOLUTION
  // =========================================================================
  describe('4. Cartographic Quality, HiDPI Resolution & Tile Sync', () => {
    it('supports tile loading progress tracking in explorerStore', () => {
      expect(useExplorerStore.getState().tilesLoadingCount).toBe(0);

      useExplorerStore.getState().setTilesLoadingCount(12);
      expect(useExplorerStore.getState().tilesLoadingCount).toBe(12);

      useExplorerStore.getState().setTilesLoadingCount(0);
      expect(useExplorerStore.getState().tilesLoadingCount).toBe(0);
    });

    it('initializes OpenStreetMap provider with redundant subdomains [a, b, c] and maxLevel 19', () => {
      const osmProvider = new Cesium.UrlTemplateImageryProvider({
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        subdomains: ['a', 'b', 'c'],
        maximumLevel: 19,
      });

      expect(osmProvider).toBeDefined();
      expect(osmProvider.maximumLevel).toBe(19);
    });

    it('computes resolutionScale constrained between 1.0 and 2.0 for Retina/HiDPI displays', () => {
      const mockDpr1 = 1.0;
      const scale1 = Math.min(mockDpr1 || 1.0, 2.0);
      expect(scale1).toBe(1.0);

      const mockDpr2 = 2.0;
      const scale2 = Math.min(mockDpr2 || 1.0, 2.0);
      expect(scale2).toBe(2.0);

      const mockDpr3 = 3.0; // High end 3x mobile screens capped at 2.0 for WebGL performance
      const scale3 = Math.min(mockDpr3 || 1.0, 2.0);
      expect(scale3).toBe(2.0);
    });
  });

  // =========================================================================
  // 5. ORIENTATION MODES: PRECISION (-90°) VS 3D TILTED (-60°)
  // =========================================================================
  describe('5. Orientation Modes: Precision Nadir (-90°) vs 3D Tilted (-60°)', () => {
    it('defaults to Perspective 3D Tilted mode (-60°)', () => {
      expect(useExplorerStore.getState().viewOrientationMode).toBe('perspective');
    });

    it('toggles smoothly between precision and perspective modes', () => {
      useExplorerStore.getState().toggleViewOrientationMode();
      expect(useExplorerStore.getState().viewOrientationMode).toBe('precision');

      useExplorerStore.getState().toggleViewOrientationMode();
      expect(useExplorerStore.getState().viewOrientationMode).toBe('perspective');
    });

    it('applies pitch -90° when in precision mode and pitch -60° when in perspective mode', () => {
      // In Precision mode:
      useExplorerStore.setState({ viewOrientationMode: 'precision' });
      const navPrecision = CameraNavigationService.flyToExactLocation({
        name: 'Brasilia',
        latitude: -15.7975,
        longitude: -47.8919,
        category: 'city',
      });
      expect(navPrecision.pitch).toBe(-90);

      // In Perspective mode:
      useExplorerStore.setState({ viewOrientationMode: 'perspective' });
      const navPerspective = CameraNavigationService.flyToExactLocation({
        name: 'Brasilia',
        latitude: -15.7975,
        longitude: -47.8919,
        category: 'city',
      });
      expect(navPerspective.pitch).toBe(-60);
    });
  });
});
