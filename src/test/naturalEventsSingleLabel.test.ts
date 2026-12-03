/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  isNaturalEventCategory,
  areEventsDuplicates,
  normalizeAndDeduplicateEvents,
} from '@/core/services/eventDeduplicationService';
import { useEventsStore } from '@/stores/eventsStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { NaturalEvent } from '@/types/events';

describe('ATLAS EARTH — Single Event Label & Redundant Label Suppression', () => {
  beforeEach(() => {
    useEventsStore.setState({
      events: [],
      selectedEvent: null,
      filter: { category: 'all', timeRangeHours: 168, status: 'all' },
    });
    useGeographicSelectionStore.setState({
      selectedLocationMarker: null,
    });
  });

  describe('1. Natural Event Category Discrimination', () => {
    it('accurately identifies all natural event categories and canonical event IDs', () => {
      // Natural event categories
      expect(isNaturalEventCategory('earthquakes')).toBe(true);
      expect(isNaturalEventCategory('earthquake')).toBe(true);
      expect(isNaturalEventCategory('wildfires')).toBe(true);
      expect(isNaturalEventCategory('wildfire')).toBe(true);
      expect(isNaturalEventCategory('severeStorms')).toBe(true);
      expect(isNaturalEventCategory('volcanoes')).toBe(true);
      expect(isNaturalEventCategory('seaLakeIce')).toBe(true);
      expect(isNaturalEventCategory('natural-events')).toBe(true);
      expect(isNaturalEventCategory('events')).toBe(true);

      // Provider IDs
      expect(isNaturalEventCategory(undefined, 'usgs_7000m8k9')).toBe(true);
      expect(isNaturalEventCategory(undefined, 'eonet_EONET_6244')).toBe(true);
      expect(isNaturalEventCategory(undefined, 'caldor_wildfire_zone')).toBe(true);
      expect(isNaturalEventCategory(undefined, 'chile_quake_01')).toBe(true);

      // Non-natural event categories (must NOT be suppressed)
      expect(isNaturalEventCategory('city')).toBe(false);
      expect(isNaturalEventCategory('country')).toBe(false);
      expect(isNaturalEventCategory('region')).toBe(false);
      expect(isNaturalEventCategory('weather')).toBe(false);
      expect(isNaturalEventCategory('satellite')).toBe(false);
      expect(isNaturalEventCategory('ocean')).toBe(false);
      expect(isNaturalEventCategory('saved_location')).toBe(false);
      expect(isNaturalEventCategory('free_coordinate')).toBe(false);
      expect(isNaturalEventCategory(undefined, 'tokyo_city_jp')).toBe(false);
    });
  });

  describe('2. USGS Earthquake Selection & Single Label Verification', () => {
    it('sets selectedEvent and configures selection marker with natural event category', () => {
      const mockQuake: NaturalEvent = {
        id: 'usgs_us7000m8k9',
        title: 'M 6.4 - 45 km S of Ovalle, Chile',
        category: 'earthquakes',
        categoryLabel: 'Earthquake (USGS)',
        coordinates: { latitude: -30.98, longitude: -71.21 },
        occurredAt: new Date(1705000000000).toISOString(),
        status: 'active',
        geometryType: 'Point',
        magnitude: 6.4,
        depthKm: 32,
        source: {
          provider: 'USGS',
          sourceUrl: 'https://earthquake.usgs.gov',
          retrievedAt: new Date().toISOString(),
        },
      };

      useEventsStore.getState().setEvents([mockQuake]);
      useEventsStore.getState().setSelectedEvent(mockQuake);

      CameraNavigationService.flyToExactLocation({
        id: mockQuake.id,
        name: mockQuake.title,
        latitude: mockQuake.coordinates.latitude,
        longitude: mockQuake.coordinates.longitude,
        category: mockQuake.category,
        color: '#EF5350',
      });

      const selectedEvent = useEventsStore.getState().selectedEvent;
      const marker = useGeographicSelectionStore.getState().selectedLocationMarker;

      expect(selectedEvent).toBeDefined();
      expect(selectedEvent?.id).toBe('usgs_us7000m8k9');
      expect(marker).toBeDefined();
      expect(marker?.id).toBe('usgs_us7000m8k9');
      expect(marker?.category).toBe('earthquakes');

      // Crucial: The category matches natural events, guaranteeing Section 12 suppresses the redundant white label
      expect(isNaturalEventCategory(marker?.category, marker?.id)).toBe(true);
    });
  });

  describe('3. NASA EONET Wildfire Selection & Single Label Verification', () => {
    it('sets selectedEvent and configures selection marker for EONET wildfire with suppressed second label', () => {
      const mockWildfire: NaturalEvent = {
        id: 'eonet_EONET_6244',
        title: 'Caldor Wildfire',
        category: 'wildfires',
        categoryLabel: 'Wildfire (NASA EONET)',
        coordinates: { latitude: 38.65, longitude: -120.35 },
        occurredAt: new Date(1705000000000).toISOString(),
        status: 'active',
        geometryType: 'Point',
        source: {
          provider: 'NASA EONET',
          sourceUrl: 'https://eonet.gsfc.nasa.gov',
          retrievedAt: new Date().toISOString(),
        },
      };

      useEventsStore.getState().setEvents([mockWildfire]);
      useEventsStore.getState().setSelectedEvent(mockWildfire);

      CameraNavigationService.flyToExactLocation({
        id: mockWildfire.id,
        name: mockWildfire.title,
        latitude: mockWildfire.coordinates.latitude,
        longitude: mockWildfire.coordinates.longitude,
        category: mockWildfire.category,
        color: '#F5A623',
      });

      const selectedEvent = useEventsStore.getState().selectedEvent;
      const marker = useGeographicSelectionStore.getState().selectedLocationMarker;

      expect(selectedEvent?.id).toBe('eonet_EONET_6244');
      expect(marker?.category).toBe('wildfires');
      expect(isNaturalEventCategory(marker?.category, marker?.id)).toBe(true);
    });
  });

  describe('4. Switching Events & Category Filtering', () => {
    it('synchronizes smoothly when switching from wildfire to earthquake without orphaned state', () => {
      const mockWildfire: NaturalEvent = {
        id: 'eonet_fire_01',
        title: 'Dixie Fire',
        category: 'wildfires',
        categoryLabel: 'Wildfire',
        coordinates: { latitude: 40.0, longitude: -121.0 },
        occurredAt: new Date().toISOString(),
        status: 'active',
        geometryType: 'Point',
        source: { provider: 'EONET', sourceUrl: '', retrievedAt: '' },
      };

      const mockQuake: NaturalEvent = {
        id: 'usgs_quake_01',
        title: 'M 7.0 - Alaska',
        category: 'earthquakes',
        categoryLabel: 'Earthquake',
        coordinates: { latitude: 61.2, longitude: -149.9 },
        occurredAt: new Date().toISOString(),
        status: 'active',
        geometryType: 'Point',
        magnitude: 7.0,
        source: { provider: 'USGS', sourceUrl: '', retrievedAt: '' },
      };

      useEventsStore.getState().setEvents([mockWildfire, mockQuake]);

      // Step 1: Select wildfire
      useEventsStore.getState().setSelectedEvent(mockWildfire);
      CameraNavigationService.flyToExactLocation({
        id: mockWildfire.id,
        name: mockWildfire.title,
        latitude: mockWildfire.coordinates.latitude,
        longitude: mockWildfire.coordinates.longitude,
        category: mockWildfire.category,
      });

      expect(useEventsStore.getState().selectedEvent?.id).toBe('eonet_fire_01');
      expect(isNaturalEventCategory(useGeographicSelectionStore.getState().selectedLocationMarker?.category)).toBe(true);

      // Step 2: Switch to earthquake
      useEventsStore.getState().setSelectedEvent(mockQuake);
      CameraNavigationService.flyToExactLocation({
        id: mockQuake.id,
        name: mockQuake.title,
        latitude: mockQuake.coordinates.latitude,
        longitude: mockQuake.coordinates.longitude,
        category: mockQuake.category,
      });

      expect(useEventsStore.getState().selectedEvent?.id).toBe('usgs_quake_01');
      expect(useGeographicSelectionStore.getState().selectedLocationMarker?.id).toBe('usgs_quake_01');
      expect(isNaturalEventCategory(useGeographicSelectionStore.getState().selectedLocationMarker?.category)).toBe(true);
    });

    it('preserves single-label integrity across all categories (earthquakes, wildfires, severeStorms, volcanoes)', () => {
      const allCategories: NaturalEvent['category'][] = ['earthquakes', 'wildfires', 'severeStorms', 'volcanoes', 'seaLakeIce'];

      for (const cat of allCategories) {
        expect(isNaturalEventCategory(cat)).toBe(true);
      }
    });
  });

  describe('5. Non-Event Modules Isolation', () => {
    it('does not suppress labels for non-event modules (weather, cities, ocean trenches, orbital objects)', () => {
      const nonEventCategories = ['city', 'country', 'region', 'weather', 'ocean', 'satellite', 'saved_location'];

      for (const cat of nonEventCategories) {
        expect(isNaturalEventCategory(cat)).toBe(false);
      }
    });
  });

  describe('6. Duplicate Marker Elimination & In-Place Selection', () => {
    it('ensures selecting a natural event marks it for Section 12 suppression (eliminating duplicate red balls and rings)', () => {
      const mockQuake: NaturalEvent = {
        id: 'usgs_us6000test',
        title: 'M 5.8 - Northern California',
        category: 'earthquakes',
        categoryLabel: 'Earthquake (USGS)',
        coordinates: { latitude: 40.5, longitude: -124.2 },
        occurredAt: new Date().toISOString(),
        status: 'active',
        geometryType: 'Point',
        magnitude: 5.8,
        depthKm: 12,
        source: { provider: 'USGS', sourceUrl: 'https://earthquake.usgs.gov', retrievedAt: '' },
      };

      useEventsStore.getState().setSelectedEvent(mockQuake);
      useGeographicSelectionStore.getState().setSelectedLocationMarker({
        id: mockQuake.id,
        name: mockQuake.title,
        latitude: mockQuake.coordinates.latitude,
        longitude: mockQuake.coordinates.longitude,
        category: mockQuake.category,
        color: '#EF5350',
        visible: true,
      });

      const marker = useGeographicSelectionStore.getState().selectedLocationMarker;
      expect(marker).not.toBeNull();
      // Section 12 checks isNaturalEventCategory(category, id) and returns early,
      // creating ZERO center/ring/label entities. Section 6 is the sole authoritative renderer.
      expect(isNaturalEventCategory(marker?.category, marker?.id)).toBe(true);
    });
  });

  describe('7. Legitimate Nearby Events Preservation', () => {
    it('does not merge distinct events from the same provider with different IDs in close proximity', () => {
      const mainshock: NaturalEvent = {
        id: 'usgs_mainshock_01',
        title: 'M 6.0 - San Francisco',
        category: 'earthquakes',
        categoryLabel: 'Earthquake (USGS)',
        geometryType: 'Point',
        coordinates: { latitude: 37.77, longitude: -122.41 },
        occurredAt: '2026-03-30T10:00:00Z',
        magnitude: 6.0,
        status: 'active',
        source: { provider: 'USGS', sourceUrl: '', retrievedAt: '' },
      };

      // Aftershock 5km away, 60 seconds later, M 5.8 (same provider, different ID)
      const aftershock: NaturalEvent = {
        id: 'usgs_aftershock_02',
        title: 'M 5.8 - San Francisco Aftershock',
        category: 'earthquakes',
        categoryLabel: 'Earthquake (USGS)',
        geometryType: 'Point',
        coordinates: { latitude: 37.79, longitude: -122.43 },
        occurredAt: '2026-03-30T10:01:00Z',
        magnitude: 5.8,
        status: 'active',
        source: { provider: 'USGS', sourceUrl: '', retrievedAt: '' },
      };

      // Must NOT be treated as duplicates because they have distinct authoritative USGS IDs
      expect(areEventsDuplicates(mainshock, aftershock)).toBe(false);

      const deduplicated = normalizeAndDeduplicateEvents([mainshock, aftershock]);
      expect(deduplicated).toHaveLength(2);
      expect(deduplicated.map((e) => e.id)).toContain('usgs_mainshock_01');
      expect(deduplicated.map((e) => e.id)).toContain('usgs_aftershock_02');
    });
  });

  describe('8. Coincident Coordinates Preservation', () => {
    it('preserves distinct events sharing identical coordinates without data loss', () => {
      const quake1: NaturalEvent = {
        id: 'usgs_depth_shallow',
        title: 'M 4.2 - Depth 5km',
        category: 'earthquakes',
        categoryLabel: 'Earthquake (USGS)',
        geometryType: 'Point',
        coordinates: { latitude: 35.0, longitude: -118.0 },
        occurredAt: '2026-03-30T08:00:00Z',
        magnitude: 4.2,
        depthKm: 5,
        status: 'active',
        source: { provider: 'USGS', sourceUrl: '', retrievedAt: '' },
      };

      const quake2: NaturalEvent = {
        id: 'usgs_depth_deep',
        title: 'M 4.5 - Depth 25km',
        category: 'earthquakes',
        categoryLabel: 'Earthquake (USGS)',
        geometryType: 'Point',
        coordinates: { latitude: 35.0, longitude: -118.0 }, // identical lat/lon
        occurredAt: '2026-03-30T12:00:00Z',
        magnitude: 4.5,
        depthKm: 25,
        status: 'active',
        source: { provider: 'USGS', sourceUrl: '', retrievedAt: '' },
      };

      const result = normalizeAndDeduplicateEvents([quake1, quake2]);
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('usgs_depth_shallow');
      expect(result[1].id).toBe('usgs_depth_deep');
    });
  });
});
