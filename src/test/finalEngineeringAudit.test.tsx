// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import '@testing-library/jest-dom/vitest';
import React from 'react';
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, act, cleanup } from '@testing-library/react';
import axios from 'axios';
import * as Cesium from 'cesium';
import {
  sanitizeExternalHttpUrl,
  resolveSafeEndpoint,
} from '@/core/utilities/urlSanitizer';
import { fetchUsgsEarthquakes } from '@/data-access/usgs/earthquakeAdapter';
import { fetchNasaEonetEvents } from '@/data-access/nasa/eonetAdapter';
import { fetchWeatherForLocation } from '@/data-access/weather/openMeteoAdapter';
import { fetchIssPosition } from '@/data-access/space/issAdapter';
import { useJournalStore } from '@/stores/journalStore';
import { useExplorerStore } from '@/stores/explorerStore';
import { EventEntityManager } from '@/geo-engine/cesium-adapter/managers/EventEntityManager';
import { OrbitalEntityManager } from '@/geo-engine/cesium-adapter/managers/OrbitalEntityManager';
import { NaturalEventContextView } from '@/components/panels/contexts/NaturalEventContextView';
import { GlobeControls } from '@/components/controls/GlobeControls';
import { NaturalEvent } from '@/types/events';
import { OrbitalObject } from '@/data-access/space/issAdapter';

function createMockViewer() {
  const entitiesList: any[] = [];
  const entities = {
    add(options: any) {
      const ent = { ...options };
      entitiesList.push(ent);
      return ent;
    },
    remove(entity: any) {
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
    get values() {
      return entitiesList;
    },
  };

  return {
    viewer: {
      entities,
      imageryLayers: { length: 1, get: () => ({ alpha: 1, show: true }) },
      isDestroyed: () => false,
    } as unknown as Cesium.Viewer,
    entitiesList,
  };
}

describe('Final Engineering Audit — Security, Resilience, Performance & Engine Verification', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe('1. External URL & Endpoint Sanitization', () => {
    it('blocks unsafe URI protocols and allows only http/https external links', () => {
      expect(sanitizeExternalHttpUrl('https://earthquake.usgs.gov/earthquakes/eventpage/us123')).toBe(
        'https://earthquake.usgs.gov/earthquakes/eventpage/us123'
      );
      expect(sanitizeExternalHttpUrl('http://example.org/report')).toBe('http://example.org/report');
      expect(sanitizeExternalHttpUrl('javascript:alert(1)')).toBeNull();
      expect(sanitizeExternalHttpUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
      expect(sanitizeExternalHttpUrl('vbscript:msgbox(1)')).toBeNull();
      expect(sanitizeExternalHttpUrl('   ')).toBeNull();
      expect(sanitizeExternalHttpUrl(undefined)).toBeNull();
    });

    it('resolves safe HTTPS endpoints and rejects untrusted non-HTTPS remote overrides', () => {
      const fallback = 'https://api.open-meteo.com/v1/forecast';
      expect(resolveSafeEndpoint(undefined, fallback)).toBe(fallback);
      expect(resolveSafeEndpoint('javascript:alert(1)', fallback)).toBe(fallback);
      expect(resolveSafeEndpoint('http://evil.example.com/feed', fallback)).toBe(fallback);
      expect(resolveSafeEndpoint('http://localhost:8080/mock-feed', fallback)).toBe(
        'http://localhost:8080/mock-feed'
      );
      expect(resolveSafeEndpoint('https://mirror.example.org/feed', fallback)).toBe(
        'https://mirror.example.org/feed'
      );
    });
  });

  describe('2. API Adapter Validation & Graceful Fallback', () => {
    it('filters invalid USGS coordinates, clamps invalid timestamps, and neutralizes unsafe sourceUrl', async () => {
      vi.spyOn(axios, 'get').mockResolvedValueOnce({
        data: {
          features: [
            {
              id: 'bad_coords',
              properties: { title: 'Invalid Lat', mag: 5.0, time: 1700000000000 },
              geometry: { coordinates: [10, 125, 10] },
            },
            {
              id: 'valid_quake',
              properties: {
                title: 'M 5.4 - Pacific Ridge',
                mag: 5.4,
                time: Number.MAX_SAFE_INTEGER,
                url: 'javascript:alert(1)',
              },
              geometry: { coordinates: [-120.5, 35.2, 12.4] },
            },
          ],
        },
      });

      const events = await fetchUsgsEarthquakes('all_day');
      expect(events).toHaveLength(1);
      expect(events[0].id).toBe('usgs_valid_quake');
      expect(events[0].sourceUrl).toBe('https://earthquake.usgs.gov/');
      expect(Number.isNaN(Date.parse(events[0].occurredAt))).toBe(false);
    });

    it('validates NASA EONET point and polygon bounds while neutralizing unsafe source URLs', async () => {
      vi.spyOn(axios, 'get').mockResolvedValueOnce({
        data: {
          events: [
            {
              id: 'EONET_BAD',
              title: 'Out of Range Fire',
              categories: [{ id: 'wildfires', title: 'Wildfires' }],
              geometry: [{ type: 'Point', coordinates: [250, 10], date: '2026-01-01T00:00:00Z' }],
            },
            {
              id: 'EONET_POLY',
              title: 'Amazon Wildfire Complex',
              link: 'data:text/html,evil',
              categories: [{ id: 'wildfires', title: 'Wildfires' }],
              geometry: [
                {
                  type: 'Polygon',
                  coordinates: [
                    [
                      [-60.1, -3.1],
                      [-60.0, -3.1],
                      [999, 999],
                      [-60.0, -3.2],
                      [-60.1, -3.2],
                    ],
                  ],
                  date: '2026-01-01T00:00:00Z',
                },
              ],
            },
          ],
        },
      });

      const events = await fetchNasaEonetEvents('open', 10);
      expect(events).toHaveLength(1);
      expect(events[0].geometryType).toBe('Polygon');
      expect(events[0].polygonCoordinates?.[0]).toHaveLength(4);
      expect(events[0].sourceUrl).toBe('https://eonet.gsfc.nasa.gov/');
    });

    it('rejects out-of-range coordinates before calling Open-Meteo', async () => {
      const spy = vi.spyOn(axios, 'get');
      await expect(fetchWeatherForLocation(120, 0)).rejects.toThrow(
        /Invalid geographic coordinates/i
      );
      expect(spy).not.toHaveBeenCalled();
    });

    it('falls back to NORAD ephemeris propagation when WTIA ISS telemetry is corrupted', async () => {
      vi.spyOn(axios, 'get').mockResolvedValueOnce({
        data: {
          latitude: 'not-a-number',
          longitude: 999,
          altitude: -50,
          velocity: 0,
        },
      });

      const iss = await fetchIssPosition();
      expect(iss.id).toBe('iss');
      expect(iss.noradId).toBe(25544);
      expect(iss.source.provider).toContain('NORAD');
      expect(iss.latitude).toBeGreaterThanOrEqual(-90);
      expect(iss.latitude).toBeLessThanOrEqual(90);
    });
  });

  describe('3. Exploration Journal Import Hardening', () => {
    beforeEach(() => {
      useJournalStore.setState({ bookmarks: [], isLoading: false });
    });

    it('rejects malformed payloads and neutralizes unsafe IDs while dropping invalid coordinates', async () => {
      await expect(useJournalStore.getState().importJournalFromJson('{"bad":true}')).rejects.toThrow();

      const hugeString = 'x'.repeat(5 * 1024 * 1024 + 10);
      await expect(useJournalStore.getState().importJournalFromJson(hugeString)).rejects.toThrow();

      const mixedPayload = JSON.stringify([
        {
          id: '__proto__',
          title: 'Unsafe Key Entry',
          coordinates: { latitude: 10, longitude: 20 },
        },
        {
          id: 'bad_coord',
          title: 'Invalid Geo',
          coordinates: { latitude: 200, longitude: 20 },
        },
        {
          id: 'valid_entry_1',
          title: '  Mount Fuji Observation  ',
          notes: 'Clear summit pass',
          tags: ['volcano', 'japan', 123],
          category: 'observation',
          coordinates: { latitude: 35.3606, longitude: 138.7274, altitude: 15000 },
          createdAt: '2026-02-01T12:00:00.000Z',
        },
      ]);

      const count = await useJournalStore.getState().importJournalFromJson(mixedPayload);
      expect(count).toBe(2);
      const saved = useJournalStore.getState().bookmarks;
      expect(saved).toHaveLength(2);
      expect(saved.some((b) => b.id === '__proto__')).toBe(false);
      expect(saved.some((b) => b.id === 'bad_coord')).toBe(false);

      const validEntry = saved.find((b) => b.id === 'valid_entry_1');
      expect(validEntry).toBeDefined();
      expect(validEntry?.title).toBe('Mount Fuji Observation');
      expect(validEntry?.tags).toEqual(['volcano', 'japan']);
    });
  });

  describe('4. Cesium Entity Managers — Polygon Safety, Stress Load & Inclination Accuracy', () => {
    it('safely filters malformed polygon vertices and handles 300-event batch updates', () => {
      const mockCtx = createMockViewer();
      const manager = new EventEntityManager(mockCtx.viewer);

      const batch: NaturalEvent[] = Array.from({ length: 300 }, (_, idx) => ({
        id: `usgs_stress_${idx}`,
        title: `M 4.2 - Stress Event ${idx}`,
        category: idx % 3 === 0 ? 'wildfires' : 'earthquakes',
        categoryLabel: 'Event',
        geometryType: idx === 0 ? 'Polygon' : 'Point',
        polygonCoordinates:
          idx === 0
            ? [
                [
                  [-60, -3],
                  [-59.5, -3],
                  [Number.NaN, -3.5],
                  [-59.5, -3.5],
                  [-60, -3.5],
                ],
              ]
            : undefined,
        coordinates: {
          latitude: ((idx % 120) - 60) * 0.9,
          longitude: ((idx % 300) - 150) * 1.1,
        },
        magnitude: 4.2,
        occurredAt: '2026-02-01T00:00:00Z',
        status: 'active',
        source: { provider: 'USGS', sourceUrl: '', retrievedAt: '' },
      }));

      expect(() =>
        manager.update(batch, null, {
          category: 'all',
          timeRangeHours: 168,
          status: 'all',
        })
      ).not.toThrow();

      // 300 point markers + 1 polygon fill + 1 polygon border = 302 entities
      expect(manager.ownedEntityCount).toBe(302);
    });

    it('projects orbital tracks using per-satellite inclination bounds (HST <= 28.5 deg)', () => {
      const mockCtx = createMockViewer();
      const manager = new OrbitalEntityManager(mockCtx.viewer);

      const hst: OrbitalObject = {
        id: 'hst',
        name: 'Hubble Space Telescope (HST)',
        noradId: 20580,
        latitude: 10.0,
        longitude: 20.0,
        altitudeKm: 535,
        velocityKmh: 27300,
        visibility: 'daylight',
        timestamp: '2026-02-01T00:00:00Z',
        subSatellitePoint: { latitude: 10.0, longitude: 20.0 },
        source: { provider: 'NORAD', sourceUrl: 'https://celestrak.org/', retrievedAt: '' },
      };

      manager.update([hst]);
      const trackEntity = mockCtx.entitiesList.find((e) => e.id === 'orbital_track_hst');
      expect(trackEntity).toBeDefined();
      const positions: Cesium.Cartesian3[] = trackEntity.polyline.positions;
      const maxAbsLatDeg = Math.max(
        ...positions.map((pos) => {
          const carto = Cesium.Cartographic.fromCartesian(pos);
          return Math.abs(Cesium.Math.toDegrees(carto.latitude));
        })
      );
      expect(maxAbsLatDeg).toBeLessThanOrEqual(29.0);
    });
  });

  describe('5. UI Security & Selector Render Isolation', () => {
    it('omits external source anchor when NaturalEventContextView receives an unsafe URI', () => {
      const unsafeEvent: NaturalEvent = {
        id: 'eonet_unsafe',
        title: 'Test Event',
        category: 'wildfires',
        categoryLabel: 'Wildfire',
        coordinates: { latitude: -10, longitude: -50 },
        occurredAt: '2026-02-01T00:00:00Z',
        status: 'active',
        geometryType: 'Point',
        sourceUrl: 'javascript:alert(1)',
        source: {
          provider: 'NASA EONET',
          sourceUrl: 'javascript:alert(1)',
          retrievedAt: '2026-02-01T00:00:00Z',
        },
      };

      const { rerender } = render(
        <NaturalEventContextView
          event={unsafeEvent}
          bookmarked={false}
          onBookmarkFeedback={vi.fn()}
          onClose={vi.fn()}
        />
      );
      expect(screen.queryByRole('link')).toBeNull();

      rerender(
        <NaturalEventContextView
          event={{
            ...unsafeEvent,
            sourceUrl: 'https://eonet.gsfc.nasa.gov/api/v3/events/EONET_1',
          }}
          bookmarked={false}
          onBookmarkFeedback={vi.fn()}
          onClose={vi.fn()}
        />
      );
      const link = screen.getByRole('link');
      expect(link).toHaveAttribute(
        'href',
        'https://eonet.gsfc.nasa.gov/api/v3/events/EONET_1'
      );
      const relTokens = (link.getAttribute('rel') || '').split(/\s+/);
      expect(relTokens).toContain('noopener');
      expect(relTokens).toContain('noreferrer');
    });

    it('isolates GlobeControls from high-frequency camera telemetry updates when not hitting scale floor', () => {
      let renderCount = 0;
      const SpyControls = () => {
        renderCount += 1;
        return <GlobeControls />;
      };

      render(<SpyControls />);
      expect(renderCount).toBe(1);

      act(() => {
        useExplorerStore.getState().setCamera({
          latitude: 12.5,
          longitude: -45.0,
          altitude: 8500000,
          heading: 15,
          pitch: -75,
        });
      });

      expect(renderCount).toBe(1);
    });
  });
});
