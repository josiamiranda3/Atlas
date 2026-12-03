import { describe, it, expect, beforeEach } from 'vitest';
import {
  generateCanonicalEventId,
  extractUsgsIdFromUrl,
  areEventsDuplicates,
  mergeEventRecords,
  normalizeAndDeduplicateEvents,
} from '@/core/services/eventDeduplicationService';
import {
  fetchOrbitalObjects,
  calculateOrbitalCartesian,
  calculateSubSatelliteCartesian,
  OrbitalObject,
} from '@/data-access/space/issAdapter';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { useExplorerStore } from '@/stores/explorerStore';
import { useEventsStore } from '@/stores/eventsStore';
import { NaturalEvent } from '@/types/events';

describe('BUG 1: Event Deduplication & Canonical Event Integrity', () => {
  beforeEach(() => {
    useEventsStore.setState({
      events: [],
      selectedEvent: null,
      filter: { category: 'all', timeRangeHours: 168, status: 'all' },
    });
  });

  it('generates stable canonical IDs for USGS and EONET events without non-deterministic components', () => {
    const id1 = generateCanonicalEventId('usgs', 'us6000jllz', 'earthquakes', -15.78, -47.92, 1700000000000);
    const id2 = generateCanonicalEventId('usgs', 'us6000jllz', 'earthquakes', -15.78, -47.92, 1700000000000);
    expect(id1).toBe('usgs_us6000jllz');
    expect(id1).toBe(id2);

    // Fallback ID when native ID is not provided
    const fallbackId1 = generateCanonicalEventId('eonet', undefined, 'wildfires', 34.05, -118.25, 1700000000000);
    const fallbackId2 = generateCanonicalEventId('eonet', undefined, 'wildfires', 34.05, -118.25, 1700000000000);
    expect(fallbackId1).toBe(fallbackId2);
    expect(fallbackId1).toContain('eonet_wildfires_34.050_-118.250_');
  });

  it('correctly extracts USGS ID from cross-referenced EONET source URLs', () => {
    const url1 = 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000m8k9';
    expect(extractUsgsIdFromUrl(url1)).toBe('us7000m8k9');

    const url2 = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/detail/ak0242b93.geojson';
    expect(extractUsgsIdFromUrl(url2)).toBe('ak0242b93');

    const nonUsgsUrl = 'https://inciweb.wildfire.gov/incident-information/calfire-1234';
    expect(extractUsgsIdFromUrl(nonUsgsUrl)).toBeNull();
  });

  it('identifies duplicate events between USGS and EONET feeds accurately', () => {
    const usgsEvent: NaturalEvent = {
      id: 'usgs_us7000m8k9',
      title: 'M 6.4 - 45 km S of Ovalle, Chile',
      category: 'earthquakes',
      categoryLabel: 'Earthquake (USGS)',
      coordinates: { latitude: -30.98, longitude: -71.21 },
      occurredAt: new Date(1705000000000).toISOString(),
      status: 'active',
      geometryType: 'Point',
      magnitude: 6.4,
      magnitudeUnit: 'M',
      sourceUrl: 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000m8k9',
      source: {
        provider: 'USGS Earthquake Hazards Program',
        sourceUrl: 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000m8k9',
        retrievedAt: new Date().toISOString(),
      },
      depthKm: 32,
    };

    const eonetEvent: NaturalEvent = {
      id: 'eonet_EONET_6244',
      title: 'Earthquake - Chile',
      category: 'earthquakes',
      categoryLabel: 'Earthquake (NASA EONET)',
      coordinates: { latitude: -30.981, longitude: -71.209 }, // ~120 meters away
      occurredAt: new Date(1705000004000).toISOString(), // 4 seconds later
      status: 'active',
      geometryType: 'Point',
      magnitude: 6.4,
      sourceUrl: 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000m8k9',
      source: {
        provider: 'NASA EONET',
        sourceUrl: 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000m8k9',
        retrievedAt: new Date().toISOString(),
      },
    };

    expect(areEventsDuplicates(usgsEvent, eonetEvent)).toBe(true);

    const merged = mergeEventRecords(usgsEvent, eonetEvent);
    expect(merged.id).toBe('usgs_us7000m8k9'); // Prefers USGS canonical ID for seismic events
    expect(merged.magnitude).toBe(6.4);
    expect(merged.depthKm).toBe(32);
    expect(merged.source.provider).toContain('USGS');
  });

  it('deduplicates a mixed feed into a clean set of canonical records', () => {
    const rawEvents: NaturalEvent[] = [
      {
        id: 'usgs_us7000m8k9',
        title: 'M 6.4 - Chile',
        category: 'earthquakes',
        categoryLabel: 'Earthquake',
        coordinates: { latitude: -30.98, longitude: -71.21 },
        occurredAt: new Date(1705000000000).toISOString(),
        status: 'active',
        geometryType: 'Point',
        magnitude: 6.4,
        source: {
          provider: 'USGS',
          sourceUrl: 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000m8k9',
          retrievedAt: new Date().toISOString(),
        },
      },
      {
        id: 'eonet_EONET_6244',
        title: 'Earthquake - Chile',
        category: 'earthquakes',
        categoryLabel: 'Earthquake',
        coordinates: { latitude: -30.981, longitude: -71.209 },
        occurredAt: new Date(1705000000000).toISOString(),
        status: 'active',
        geometryType: 'Point',
        magnitude: 6.4,
        sourceUrl: 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000m8k9',
        source: {
          provider: 'NASA EONET',
          sourceUrl: 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000m8k9',
          retrievedAt: new Date().toISOString(),
        },
      },
      {
        id: 'eonet_EONET_6245',
        title: 'Wildfire - California',
        category: 'wildfires',
        categoryLabel: 'Wildfire',
        coordinates: { latitude: 34.05, longitude: -118.25 },
        occurredAt: new Date(1705000100000).toISOString(),
        status: 'active',
        geometryType: 'Point',
        source: {
          provider: 'NASA EONET',
          sourceUrl: 'https://eonet.gsfc.nasa.gov',
          retrievedAt: new Date().toISOString(),
        },
      },
    ];

    const deduplicated = normalizeAndDeduplicateEvents(rawEvents);
    expect(deduplicated.length).toBe(2);
    expect(deduplicated.find((e) => e.category === 'earthquakes')?.id).toBe('usgs_us7000m8k9');
    expect(deduplicated.find((e) => e.category === 'wildfires')?.id).toBe('eonet_EONET_6245');
  });

  it('guarantees idempotent upsertEvents without marker multiplication on repeated refreshes', () => {
    const initialEvents: NaturalEvent[] = [
      {
        id: 'usgs_event_1',
        title: 'M 5.1 - Tokyo',
        category: 'earthquakes',
        categoryLabel: 'Earthquake',
        coordinates: { latitude: 35.67, longitude: 139.65 },
        occurredAt: new Date(1700000000000).toISOString(),
        status: 'active',
        geometryType: 'Point',
        magnitude: 5.1,
        source: {
          provider: 'USGS',
          sourceUrl: 'https://earthquake.usgs.gov',
          retrievedAt: new Date().toISOString(),
        },
      },
      {
        id: 'eonet_fire_1',
        title: 'Wildfire - Sydney',
        category: 'wildfires',
        categoryLabel: 'Wildfire',
        coordinates: { latitude: -33.86, longitude: 151.20 },
        occurredAt: new Date(1700000000000).toISOString(),
        status: 'active',
        geometryType: 'Point',
        source: {
          provider: 'NASA EONET',
          sourceUrl: 'https://eonet.gsfc.nasa.gov',
          retrievedAt: new Date().toISOString(),
        },
      },
    ];

    // Refresh 1
    useEventsStore.getState().upsertEvents(initialEvents);
    expect(useEventsStore.getState().events.length).toBe(2);

    // Refresh 2 (same data reloaded)
    useEventsStore.getState().upsertEvents(initialEvents);
    expect(useEventsStore.getState().events.length).toBe(2);

    // Refresh 3 (with slightly updated magnitude on Tokyo event)
    const updatedEvents: NaturalEvent[] = [
      {
        id: 'usgs_event_1',
        title: 'M 5.2 - Tokyo (Revised)',
        category: 'earthquakes',
        categoryLabel: 'Earthquake',
        coordinates: { latitude: 35.67, longitude: 139.65 },
        occurredAt: new Date(1700000000000).toISOString(),
        status: 'active',
        geometryType: 'Point',
        magnitude: 5.2,
        source: {
          provider: 'USGS',
          sourceUrl: 'https://earthquake.usgs.gov',
          retrievedAt: new Date().toISOString(),
        },
      },
    ];

    useEventsStore.getState().upsertEvents(updatedEvents);
    const storeEvents = useEventsStore.getState().events;
    expect(storeEvents.length).toBe(2);
    expect(storeEvents.find((e) => e.id === 'usgs_event_1')?.magnitude).toBe(5.2);
    expect(storeEvents.find((e) => e.id === 'usgs_event_1')?.title).toBe('M 5.2 - Tokyo (Revised)');
  });
});

describe('BUG 2: Orbital Camera Targeting & 3D Celestial Geometry', () => {
  beforeEach(() => {
    useExplorerStore.setState({
      activeFlyTo: null,
    });
  });

  it('distinguishes true 3D orbital space position from sub-satellite ground nadir projection', () => {
    const testObj: OrbitalObject = {
      id: 'iss',
      name: 'International Space Station (ISS)',
      noradId: 25544,
      latitude: 25.0,
      longitude: -40.0,
      altitudeKm: 420.5,
      velocityKmh: 27580,
      visibility: 'daylight',
      timestamp: Date.now(),
      subSatellitePoint: {
        latitude: 25.0,
        longitude: -40.0,
      },
      source: {
        provider: 'NORAD Ephemeris Propagation',
        sourceUrl: 'https://celestrak.org/',
        retrievedAt: new Date().toISOString(),
      },
    };

    const orbitalCoords = calculateOrbitalCartesian(testObj);
    const subSatCoords = calculateSubSatelliteCartesian(testObj);

    expect(orbitalCoords.latitude).toBe(25.0);
    expect(orbitalCoords.longitude).toBe(-40.0);
    expect(orbitalCoords.altitudeMeters).toBe(420500); // 420.5 km = 420,500 meters in space

    expect(subSatCoords.latitude).toBe(25.0);
    expect(subSatCoords.longitude).toBe(-40.0);
    expect(subSatCoords.altitudeMeters).toBe(0); // Ground surface
  });

  it('navigates camera directly to 3D orbital space when focusOrbitalObject is called', () => {
    const testObj: OrbitalObject = {
      id: 'iss',
      name: 'International Space Station (ISS)',
      noradId: 25544,
      latitude: -12.5,
      longitude: 80.2,
      altitudeKm: 420.0,
      velocityKmh: 27600,
      visibility: 'daylight',
      timestamp: Date.now(),
      subSatellitePoint: {
        latitude: -12.5,
        longitude: 80.2,
      },
      source: {
        provider: 'NORAD Ephemeris Propagation',
        sourceUrl: 'https://celestrak.org/',
        retrievedAt: new Date().toISOString(),
      },
    };

    CameraNavigationService.focusOrbitalObject(testObj);

    const activeFlyTo = useExplorerStore.getState().activeFlyTo;
    expect(activeFlyTo).toBeDefined();
    expect(activeFlyTo?.latitude).toBe(-12.5);
    expect(activeFlyTo?.longitude).toBe(80.2);
    expect(activeFlyTo?.targetAltitude).toBe(420000); // Orbital target altitude in meters!
    expect(activeFlyTo?.isOrbital).toBe(true);
    expect(activeFlyTo?.pitch).toBe(-30); // Oblique angle framing Earth globe in background
    expect(activeFlyTo?.altitude).toBe(350000); // Range distance from 3D satellite
  });

  it('navigates camera to Earth surface nadir when flyToSubSatellitePoint is called', () => {
    const testObj: OrbitalObject = {
      id: 'css',
      name: 'Tiangong Space Station (CSS)',
      noradId: 48274,
      latitude: 10.0,
      longitude: 100.0,
      altitudeKm: 389.2,
      velocityKmh: 27650,
      visibility: 'daylight',
      timestamp: Date.now(),
      subSatellitePoint: {
        latitude: 10.0,
        longitude: 100.0,
      },
      source: {
        provider: 'NORAD Ephemeris Propagation',
        sourceUrl: 'https://celestrak.org/',
        retrievedAt: new Date().toISOString(),
      },
    };

    CameraNavigationService.flyToSubSatellitePoint(testObj);

    const activeFlyTo = useExplorerStore.getState().activeFlyTo;
    expect(activeFlyTo).toBeDefined();
    expect(activeFlyTo?.latitude).toBe(10.0);
    expect(activeFlyTo?.longitude).toBe(100.0);
    expect(activeFlyTo?.targetAltitude).toBe(0); // Surface target
    expect(activeFlyTo?.isOrbital).toBe(false);
  });

  it('supports multiple orbital objects (ISS, Tiangong CSS, Hubble HST) with realistic orbital parameters', async () => {
    const objects = await fetchOrbitalObjects();
    expect(objects.length).toBe(3);

    const iss = objects.find((o) => o.id === 'iss');
    const css = objects.find((o) => o.id === 'css');
    const hst = objects.find((o) => o.id === 'hst');

    expect(iss).toBeDefined();
    expect(iss?.noradId).toBe(25544);
    expect(iss?.altitudeKm).toBeGreaterThan(400);
    expect(iss?.altitudeKm).toBeLessThan(440);

    expect(css).toBeDefined();
    expect(css?.noradId).toBe(48274);
    expect(css?.altitudeKm).toBeGreaterThan(370);
    expect(css?.altitudeKm).toBeLessThan(410);

    expect(hst).toBeDefined();
    expect(hst?.noradId).toBe(20580);
    expect(hst?.altitudeKm).toBeGreaterThan(500);
    expect(hst?.altitudeKm).toBeLessThan(560);
  });
});
