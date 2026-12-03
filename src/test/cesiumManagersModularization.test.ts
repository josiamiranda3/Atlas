/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as Cesium from 'cesium';
import { EventEntityManager } from '@/geo-engine/cesium-adapter/managers/EventEntityManager';
import { MarkerEntityManager } from '@/geo-engine/cesium-adapter/managers/MarkerEntityManager';
import { OrbitalEntityManager } from '@/geo-engine/cesium-adapter/managers/OrbitalEntityManager';
import { MeasurementEntityManager } from '@/geo-engine/cesium-adapter/managers/MeasurementEntityManager';
import { GeographicEntityManager } from '@/geo-engine/cesium-adapter/managers/GeographicEntityManager';
import { SelectionEntityManager } from '@/geo-engine/cesium-adapter/managers/SelectionEntityManager';
import { ImageryLayerManager } from '@/geo-engine/cesium-adapter/layers/ImageryLayer';
import {
  isViewerAlive,
  isFiniteLatLon,
} from '@/geo-engine/cesium-adapter/utils/cesiumValidation';
import {
  computeCoincidentMicroOffset,
  getPickedEntityMetadata,
} from '@/geo-engine/cesium-adapter/utils/cesiumEntityUtils';
import {
  safeToDegrees,
  safeToRadians,
} from '@/geo-engine/cesium-adapter/cesiumMathUtils';
import { NaturalEvent } from '@/types/events';
import { MarkerCategory, MarkerItem } from '@/stores/useMarkerStore';
import { OrbitalObject } from '@/data-access/space/issAdapter';
import { VERIFIED_OCEAN_TRENCHES } from '@/data-access/geography/oceanData';
import { ContinentGeometry } from '@/data-access/geography/continentDataset';
import { GeographicLayer } from '@/types/layers';

/**
 * Lightweight mock of Cesium.Viewer with an in-memory EntityCollection and ImageryLayerCollection
 * to deterministically test entity ownership, cleanup, duplicate prevention, and destruction safety.
 */
function createMockViewer() {
  const entitiesList: any[] = [];
  const imageryLayersList: any[] = [{ alpha: 1, show: true }]; // Index 0 = base OSM layer
  let destroyed = false;

  const entities = {
    add(options: any) {
      if (destroyed) throw new Error('DeveloperError: This object was destroyed');
      const ent = { ...options };
      entitiesList.push(ent);
      return ent;
    },
    remove(entity: any) {
      if (destroyed) throw new Error('DeveloperError: This object was destroyed');
      const idx = entitiesList.indexOf(entity);
      if (idx >= 0) {
        entitiesList.splice(idx, 1);
        return true;
      }
      return false;
    },
    contains(entity: any) {
      return entitiesList.includes(entity);
    },
    getById(id: string) {
      return entitiesList.find((e) => e.id === id);
    },
    get values() {
      return entitiesList;
    },
  };

  const imageryLayers = {
    get length() {
      return imageryLayersList.length;
    },
    get(index: number) {
      return imageryLayersList[index];
    },
    addImageryProvider(provider: any) {
      if (destroyed) throw new Error('DeveloperError: This object was destroyed');
      const layer = { provider, alpha: 1.0, show: true };
      imageryLayersList.push(layer);
      return layer;
    },
    remove(layer: any) {
      if (destroyed) throw new Error('DeveloperError: This object was destroyed');
      const idx = imageryLayersList.indexOf(layer);
      if (idx >= 0) {
        imageryLayersList.splice(idx, 1);
        return true;
      }
      return false;
    },
    contains(layer: any) {
      return imageryLayersList.includes(layer);
    },
  };

  const viewer = {
    entities,
    imageryLayers,
    isDestroyed: () => destroyed,
    destroy: () => {
      destroyed = true;
    },
  };

  return {
    viewer: viewer as unknown as Cesium.Viewer,
    entitiesList,
    imageryLayersList,
    markDestroyed: () => {
      destroyed = true;
    },
  };
}

describe('ATLAS EARTH — Cesium Engine Modularization & Entity Managers', () => {
  let mockCtx: ReturnType<typeof createMockViewer>;

  beforeEach(() => {
    mockCtx = createMockViewer();
  });

  describe('1. Utils & Backwards Compatibility', () => {
    it('preserves safeToDegrees and safeToRadians exports and guards invalid values', () => {
      expect(safeToDegrees(Math.PI)).toBeCloseTo(180, 5);
      expect(safeToDegrees(NaN, -1)).toBe(-1);
      expect(safeToRadians(180)).toBeCloseTo(Math.PI, 5);
      expect(safeToRadians(undefined, 0)).toBe(0);
    });

    it('validates coordinates and viewer lifecycle state safely', () => {
      expect(isFiniteLatLon(-12.97, -38.5)).toBe(true);
      expect(isFiniteLatLon(95, 0)).toBe(false);
      expect(isFiniteLatLon(NaN, 10)).toBe(false);

      expect(isViewerAlive(mockCtx.viewer)).toBe(true);
      mockCtx.markDestroyed();
      expect(isViewerAlive(mockCtx.viewer)).toBe(false);
      expect(isViewerAlive(null)).toBe(false);
    });

    it('computes deterministic micro-offsets for coincident coordinates', () => {
      const origin = computeCoincidentMicroOffset(35.0, -118.0, 0);
      expect(origin).toEqual({ latitude: 35.0, longitude: -118.0 });

      const shifted1 = computeCoincidentMicroOffset(35.0, -118.0, 1);
      const shifted2 = computeCoincidentMicroOffset(35.0, -118.0, 2);
      expect(shifted1.latitude).not.toBe(35.0);
      expect(shifted1.longitude).not.toBe(shifted2.longitude);
    });
  });

  describe('2. EventEntityManager — Deduplication, Selection & Cleanup', () => {
    const sampleQuake: NaturalEvent = {
      id: 'usgs_q1',
      title: 'M 6.1 - Pacific Ocean',
      category: 'earthquakes',
      categoryLabel: 'Earthquake (USGS)',
      geometryType: 'Point',
      coordinates: { latitude: 10.0, longitude: 120.0 },
      magnitude: 6.1,
      depthKm: 15,
      occurredAt: '2026-03-30T10:00:00Z',
      status: 'active',
      source: { provider: 'USGS', sourceUrl: '', retrievedAt: '' },
    };

    const defaultFilter = {
      category: 'all' as const,
      timeRangeHours: 168,
      status: 'active' as const,
      minMagnitude: 0,
      searchQuery: '',
    };

    it('prevents runtime duplicate canonical IDs and renders a single marker per event', () => {
      const manager = new EventEntityManager(mockCtx.viewer);
      manager.update([sampleQuake, { ...sampleQuake }], null, defaultFilter);

      expect(manager.ownedEntityCount).toBe(1);
      expect(mockCtx.entitiesList).toHaveLength(1);
      expect(mockCtx.entitiesList[0].id).toBe('event_marker_usgs_q1');
      expect(getPickedEntityMetadata({ id: mockCtx.entitiesList[0] }, '_naturalEvent')?.id).toBe('usgs_q1');
    });

    it('updates selected event in-place with a single highlight ring and cleans up on deselect', () => {
      const manager = new EventEntityManager(mockCtx.viewer);
      manager.update([sampleQuake], sampleQuake, defaultFilter);

      // 1 central marker + 1 highlight ring
      expect(manager.ownedEntityCount).toBe(2);
      const marker = mockCtx.entitiesList.find((e) => e.id === 'event_marker_usgs_q1');
      const highlight = mockCtx.entitiesList.find((e) => e.id === 'event_highlight_usgs_q1');
      expect(marker).toBeDefined();
      expect(highlight).toBeDefined();

      // Deselect restores single entity
      manager.update([sampleQuake], null, defaultFilter);
      expect(manager.ownedEntityCount).toBe(1);
      expect(mockCtx.entitiesList.find((e) => e.id === 'event_highlight_usgs_q1')).toBeUndefined();
    });

    it('separates distinct events sharing identical coordinates with micro-dispersion', () => {
      const manager = new EventEntityManager(mockCtx.viewer);
      const secondQuake: NaturalEvent = {
        ...sampleQuake,
        id: 'usgs_q2',
        title: 'M 4.5 - Deeper shock',
        magnitude: 4.5,
      };

      manager.update([sampleQuake, secondQuake], null, defaultFilter);
      expect(manager.ownedEntityCount).toBe(2);
      expect(mockCtx.entitiesList[0].position).not.toEqual(mockCtx.entitiesList[1].position);
    });
  });

  describe('3. SelectionEntityManager — Natural Event Suppression', () => {
    it('suppresses generic selection marker for natural events so no duplicate red dot is created', () => {
      const manager = new SelectionEntityManager(mockCtx.viewer);
      manager.update({
        id: 'usgs_q1',
        name: 'M 6.1 Earthquake',
        latitude: 10.0,
        longitude: 120.0,
        category: 'earthquakes',
        color: '#EF5350',
        visible: true,
      });

      expect(manager.ownedEntityCount).toBe(0);
      expect(mockCtx.entitiesList).toHaveLength(0);
    });

    it('creates center dot, outer halo ring, and label for standard city/country/coordinate selections', () => {
      const manager = new SelectionEntityManager(mockCtx.viewer);
      manager.update({
        id: 'city_salvador',
        name: 'Salvador',
        latitude: -12.9714,
        longitude: -38.5014,
        category: 'city',
        color: '#00E5FF',
        visible: true,
      });

      expect(manager.ownedEntityCount).toBe(3);
      expect(mockCtx.entitiesList).toHaveLength(3);

      manager.clear();
      expect(manager.ownedEntityCount).toBe(0);
      expect(mockCtx.entitiesList).toHaveLength(0);
    });
  });

  describe('4. MarkerEntityManager, OrbitalEntityManager & MeasurementEntityManager', () => {
    it('MarkerEntityManager filters by visibility and category and attaches _markerItem metadata', () => {
      const manager = new MarkerEntityManager(mockCtx.viewer);
      const markers: MarkerItem[] = [
        {
          id: 'm1',
          label: 'Tokyo',
          category: 'search_result',
          latitude: 35.6762,
          longitude: 139.6503,
          visible: true,
          createdAt: '2026-01-01T00:00:00Z',
        },
        {
          id: 'm2',
          label: 'Hidden Saved',
          category: 'saved_location',
          latitude: 0,
          longitude: 0,
          visible: true,
          createdAt: '2026-01-01T00:00:00Z',
        },
      ];
      const visibility: Record<MarkerCategory, boolean> = {
        search_result: true,
        saved_location: false,
        custom_marker: true,
        natural_event: true,
        discovery: true,
        satellite: true,
      };

      manager.update(markers, visibility, 'm1');
      expect(manager.ownedEntityCount).toBe(1);
      expect(getPickedEntityMetadata({ id: mockCtx.entitiesList[0] }, '_markerItem')?.id).toBe('m1');
    });

    it('OrbitalEntityManager creates 4 entities per orbital object and cleans up obsolete ones', () => {
      const manager = new OrbitalEntityManager(mockCtx.viewer);
      const iss: OrbitalObject = {
        id: 'iss',
        name: 'International Space Station (ISS)',
        noradId: 25544,
        latitude: 12.5,
        longitude: -45.2,
        altitudeKm: 420,
        velocityKmh: 27600,
        visibility: 'daylight',
        timestamp: 1700000000,
        subSatellitePoint: { latitude: 12.5, longitude: -45.2 },
        source: { provider: 'WhereTheISS', sourceUrl: 'https://wheretheiss.at', retrievedAt: '2026-01-01T00:00:00Z' },
      };
      const hst: OrbitalObject = {
        ...iss,
        id: 'hst',
        noradId: 20580,
        name: 'Hubble Space Telescope (HST)',
        altitudeKm: 540,
      };

      manager.update([iss, hst]);
      expect(manager.ownedEntityCount).toBe(8);

      // Update with only ISS -> HST's 4 entities removed cleanly
      manager.update([iss]);
      expect(manager.ownedEntityCount).toBe(4);
    });

    it('MeasurementEntityManager builds vertex/line/polygon entities and exports GeoJSON', () => {
      const manager = new MeasurementEntityManager(mockCtx.viewer);
      const pts = [
        { id: 'p1', latitude: 0, longitude: 0 },
        { id: 'p2', latitude: 0, longitude: 1 },
        { id: 'p3', latitude: 1, longitude: 1 },
      ];

      manager.update(pts, 'area');
      // 3 vertices + 1 line + 1 polygon
      expect(manager.ownedEntityCount).toBe(5);

      const geoJson = manager.toGeoJson(pts, 'area');
      expect(geoJson).toMatchObject({
        type: 'Feature',
        geometry: { type: 'Polygon' },
      });
    });
  });

  describe('5. GeographicEntityManager & Resource Ownership Isolation', () => {
    it('updates territory bounds, continent geometry, and ocean trenches independently', () => {
      const geoManager = new GeographicEntityManager(mockCtx.viewer);
      const markerManager = new MarkerEntityManager(mockCtx.viewer);

      // Add a smart marker owned by MarkerEntityManager
      markerManager.update(
        [
          {
            id: 'pinned_1',
            label: 'Pin',
            category: 'custom_marker',
            latitude: 10,
            longitude: 10,
            visible: true,
            createdAt: '2026-01-01',
          },
        ],
        {
          search_result: true,
          saved_location: true,
          custom_marker: true,
          natural_event: true,
          discovery: true,
          satellite: true,
        },
        null
      );

      // Add territory bounds, continent, and ocean trenches
      geoManager.updateTerritoryBounds({ west: -10, south: -10, east: 10, north: 10 });
      const mockContinent: ContinentGeometry = {
        id: 'europe',
        name: 'Europe',
        localizedName: 'Europa',
        source: 'Natural Earth',
        description: 'European continent',
        bounds: { west: -10, south: 35, east: 40, north: 70 },
        areaKm2: 10180000,
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [-10, 35],
              [40, 35],
              [40, 70],
              [-10, 70],
              [-10, 35],
            ],
          ],
        },
      };
      geoManager.updateContinent(mockContinent);
      geoManager.updateOceanTrenches(true, VERIFIED_OCEAN_TRENCHES);

      const totalGeoBeforeClear = geoManager.ownedEntityCount;
      expect(totalGeoBeforeClear).toBe(2 + 3 + VERIFIED_OCEAN_TRENCHES.length);
      expect(mockCtx.entitiesList).toHaveLength(1 + totalGeoBeforeClear);

      // Clearing GeographicEntityManager MUST leave MarkerEntityManager's entity intact!
      geoManager.dispose();
      expect(geoManager.ownedEntityCount).toBe(0);
      expect(markerManager.ownedEntityCount).toBe(1);
      expect(mockCtx.entitiesList).toHaveLength(1);
    });

    it('handles destroyed Viewer safely without throwing errors during cleanup', () => {
      const eventManager = new EventEntityManager(mockCtx.viewer);
      const selectionManager = new SelectionEntityManager(mockCtx.viewer);
      const geoManager = new GeographicEntityManager(mockCtx.viewer);
      const imageryManager = new ImageryLayerManager(mockCtx.viewer);

      selectionManager.update({
        id: 'test_pt',
        name: 'Test Point',
        latitude: 15,
        longitude: 25,
        category: 'city',
        visible: true,
      });
      geoManager.updateTerritoryBounds({ west: 0, south: 0, east: 5, north: 5 });

      // Simulate Cesium Viewer destruction before React effect cleanups finish
      mockCtx.markDestroyed();

      expect(() => eventManager.dispose()).not.toThrow();
      expect(() => selectionManager.dispose()).not.toThrow();
      expect(() => geoManager.dispose()).not.toThrow();
      expect(() => imageryManager.dispose()).not.toThrow();
    });
  });

  describe('6. ImageryLayerManager', () => {
    it('updates base OSM layer opacity and visibility without duplicating layers', () => {
      const imageryManager = new ImageryLayerManager(mockCtx.viewer);
      const layers: GeographicLayer[] = [
        {
          id: 'osm-standard',
          name: 'OpenStreetMap',
          provider: 'osm',
          category: 'basemap',
          enabled: true,
          opacity: 0.75,
          timeSupported: false,
          available: true,
          description: 'Base map',
          attribution: 'OSM',
          source: {
            provider: 'OpenStreetMap',
            sourceUrl: 'https://www.openstreetmap.org',
            retrievedAt: '2026-01-01T00:00:00Z',
          },
        },
      ];

      imageryManager.sync(layers);
      expect(mockCtx.imageryLayersList[0].alpha).toBe(0.75);
      expect(mockCtx.imageryLayersList[0].show).toBe(true);
      expect(mockCtx.imageryLayersList).toHaveLength(1);
    });
  });
});
