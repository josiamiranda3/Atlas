import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  parseCompositeQuery,
  searchGeographic,
  searchAllGeographic,
  searchAdministrativeDivisions,
} from '../core/services/unifiedSearchService';
import {
  identifyFeatureAtCoordinates,
  calculateGeometryBounds,
  getCountryGeometry,
  getAdministrativeGeometry,
  fitGeometryOnGlobe,
} from '../core/services/geometryService';
import { CameraNavigationService } from '../core/services/cameraNavigationService';
import { useMarkerStore } from '../stores/useMarkerStore';
import { useGeographicSelectionStore } from '../stores/useGeographicSelectionStore';
import { useExplorerStore } from '../stores/explorerStore';
import { useLocationStore } from '../stores/locationStore';
import { GLOBAL_ADMINISTRATIVE_REGIONS } from '../data-access/geography/administrativeDataset';

// Mock Open-Meteo Geocoding to provide deterministic acceptance test responses
vi.mock('../data-access/weather/openMeteoAdapter', async () => {
  const actual = await vi.importActual<typeof import('../data-access/weather/openMeteoAdapter')>(
    '../data-access/weather/openMeteoAdapter'
  );

  return {
    ...actual,
    searchOpenMeteoLocations: vi.fn(async (query: string) => {
      const q = query.toLowerCase().trim();

      const mockDatabase: Record<string, Array<{ id: number; name: string; latitude: number; longitude: number; country?: string; country_code?: string; admin1?: string }>> = {
        rome: [
          { id: 3169070, name: 'Rome', latitude: 41.8919, longitude: 12.5113, country: 'Italy', country_code: 'IT', admin1: 'Lazio' },
          { id: 4219762, name: 'Rome', latitude: 34.257, longitude: -85.1646, country: 'United States', country_code: 'US', admin1: 'Georgia' },
        ],
        paris: [
          { id: 2988507, name: 'Paris', latitude: 48.8534, longitude: 2.3488, country: 'France', country_code: 'FR', admin1: 'Île-de-France' },
          { id: 4717560, name: 'Paris', latitude: 33.6609, longitude: -95.5555, country: 'United States', country_code: 'US', admin1: 'Texas' },
        ],
        tokyo: [
          { id: 1850147, name: 'Tokyo', latitude: 35.6895, longitude: 139.6917, country: 'Japan', country_code: 'JP', admin1: 'Tokyo' },
        ],
        seoul: [
          { id: 1835848, name: 'Seoul', latitude: 37.5665, longitude: 126.978, country: 'South Korea', country_code: 'KR', admin1: 'Seoul' },
        ],
        salvador: [
          { id: 3450554, name: 'Salvador', latitude: -12.9714, longitude: -38.5014, country: 'Brazil', country_code: 'BR', admin1: 'Bahia' },
        ],
        'buenos aires': [
          { id: 3435910, name: 'Buenos Aires', latitude: -34.6131, longitude: -58.3772, country: 'Argentina', country_code: 'AR', admin1: 'Buenos Aires' },
        ],
        'new york': [
          { id: 5128581, name: 'New York', latitude: 40.7143, longitude: -74.006, country: 'United States', country_code: 'US', admin1: 'New York' },
        ],
        london: [
          { id: 2643743, name: 'London', latitude: 51.5085, longitude: -0.1257, country: 'United Kingdom', country_code: 'GB', admin1: 'England' },
        ],
        lisbon: [
          { id: 2267057, name: 'Lisbon', latitude: 38.7167, longitude: -9.1333, country: 'Portugal', country_code: 'PT', admin1: 'Lisbon' },
        ],
        berlin: [
          { id: 2950159, name: 'Berlin', latitude: 52.5244, longitude: 13.4105, country: 'Germany', country_code: 'DE', admin1: 'Berlin' },
        ],
        cairo: [
          { id: 360630, name: 'Cairo', latitude: 30.0626, longitude: 31.2497, country: 'Egypt', country_code: 'EG', admin1: 'Cairo' },
        ],
        sydney: [
          { id: 2147714, name: 'Sydney', latitude: -33.8678, longitude: 151.2073, country: 'Australia', country_code: 'AU', admin1: 'New South Wales' },
        ],
        'mexico city': [
          { id: 3530597, name: 'Mexico City', latitude: 19.4285, longitude: -99.1277, country: 'Mexico', country_code: 'MX', admin1: 'Mexico City' },
        ],
        'cape town': [
          { id: 3369157, name: 'Cape Town', latitude: -33.9258, longitude: 18.4232, country: 'South Africa', country_code: 'ZA', admin1: 'Western Cape' },
        ],
      };

      for (const [key, results] of Object.entries(mockDatabase)) {
        if (q.includes(key)) {
          return results;
        }
      }

      return [];
    }),
  };
});

describe('ATLAS EARTH — Global Geographic Discovery & Smart Location Markers', () => {
  beforeEach(() => {
    useLocationStore.getState().setSelectedLocation(null);
    useLocationStore.getState().setSelectedCountry(null);
    useGeographicSelectionStore.getState().clearAllSelections();
    useMarkerStore.setState({ markers: [], activeFocusedMarkerId: null });
    useExplorerStore.getState().clearFlyTo();
  });

  // 1. COMPOSITE QUERY PARSER
  describe('Composite Query Parser', () => {
    it('parses "Rome, Italy" into city and country tokens', () => {
      const parsed = parseCompositeQuery('Rome, Italy');
      expect(parsed.primaryToken).toBe('Rome');
      expect(parsed.countryToken).toBe('Italy');
      expect(parsed.isCoordinate).toBe(false);
    });

    it('parses "Salvador, Bahia, Brazil" into city, administrative area, and country', () => {
      const parsed = parseCompositeQuery('Salvador, Bahia, Brazil');
      expect(parsed.primaryToken).toBe('Salvador');
      expect(parsed.adminToken).toBe('Bahia');
      expect(parsed.countryToken).toBe('Brazil');
    });

    it('identifies coordinate strings', () => {
      const parsed = parseCompositeQuery('-15.7975, -47.8919');
      expect(parsed.isCoordinate).toBe(true);
    });
  });

  // 2. REQUIRED ACCEPTANCE SEARCHES (All 14 Specified Global Locations)
  describe('Required Acceptance Searches (All 14 Specified Global Locations)', () => {
    const acceptanceQueries = [
      { query: 'Rome, Italy', expectedName: 'Rome', expectedCountryCode: 'IT', expectedAdmin: 'Lazio' },
      { query: 'Paris, France', expectedName: 'Paris', expectedCountryCode: 'FR', expectedAdmin: 'Île-de-France' },
      { query: 'Tokyo, Japan', expectedName: 'Tokyo', expectedCountryCode: 'JP', expectedAdmin: 'Tokyo' },
      { query: 'Seoul, South Korea', expectedName: 'Seoul', expectedCountryCode: 'KR', expectedAdmin: 'Seoul' },
      { query: 'Salvador, Bahia, Brazil', expectedName: 'Salvador', expectedCountryCode: 'BR', expectedAdmin: 'Bahia' },
      { query: 'Buenos Aires, Argentina', expectedName: 'Buenos Aires', expectedCountryCode: 'AR', expectedAdmin: 'Buenos Aires' },
      { query: 'New York, United States', expectedName: 'New York', expectedCountryCode: 'US', expectedAdmin: 'New York' },
      { query: 'London, United Kingdom', expectedName: 'London', expectedCountryCode: 'GB', expectedAdmin: 'England' },
      { query: 'Lisbon, Portugal', expectedName: 'Lisbon', expectedCountryCode: 'PT', expectedAdmin: 'Lisbon' },
      { query: 'Berlin, Germany', expectedName: 'Berlin', expectedCountryCode: 'DE', expectedAdmin: 'Berlin' },
      { query: 'Cairo, Egypt', expectedName: 'Cairo', expectedCountryCode: 'EG', expectedAdmin: 'Cairo' },
      { query: 'Sydney, Australia', expectedName: 'Sydney', expectedCountryCode: 'AU', expectedAdmin: 'New South Wales' },
      { query: 'Mexico City, Mexico', expectedName: 'Mexico City', expectedCountryCode: 'MX', expectedAdmin: 'Mexico City' },
      { query: 'Cape Town, South Africa', expectedName: 'Cape Town', expectedCountryCode: 'ZA', expectedAdmin: 'Western Cape' },
    ];

    acceptanceQueries.forEach(({ query, expectedName, expectedCountryCode, expectedAdmin }) => {
      it(`resolves "${query}" to ${expectedName} in ${expectedCountryCode} (${expectedAdmin})`, async () => {
        const searchOutput = await searchGeographic(query);
        expect(searchOutput.results.length).toBeGreaterThan(0);

        const top = searchOutput.results[0];
        expect(top.name).toBe(expectedName);
        expect(top.countryCode).toBe(expectedCountryCode);
        if (expectedAdmin) {
          expect(top.admin1).toBe(expectedAdmin);
        }
      });
    });

    it('ranks Rome, Italy above Rome, Georgia USA when searching "Rome, Italy"', async () => {
      const output = await searchGeographic('Rome, Italy');
      expect(output.results.length).toBeGreaterThan(0);
      expect(output.results[0].countryCode).toBe('IT');
      expect(output.results[0].admin1).toBe('Lazio');
    });
  });

  // 3. FIRST-LEVEL ADMINISTRATIVE DIVISIONS
  describe('First-Level Administrative Divisions (States, Provinces, Regions)', () => {
    it('contains verified administrative divisions like Bahia, Lazio, and Île-de-France', () => {
      expect(GLOBAL_ADMINISTRATIVE_REGIONS.length).toBeGreaterThanOrEqual(15);

      const bahia = GLOBAL_ADMINISTRATIVE_REGIONS.find((r) => r.code === 'BR-BA');
      expect(bahia).toBeDefined();
      expect(bahia?.capital).toBe('Salvador');
      expect(bahia?.countryCode).toBe('BR');

      const lazio = GLOBAL_ADMINISTRATIVE_REGIONS.find((r) => r.code === 'IT-62');
      expect(lazio).toBeDefined();
      expect(lazio?.capital).toBe('Rome');

      const idf = GLOBAL_ADMINISTRATIVE_REGIONS.find((r) => r.code === 'FR-IDF');
      expect(idf).toBeDefined();
      expect(idf?.capital).toBe('Paris');
    });

    it('searches administrative divisions by name or code', () => {
      const bahiaResults = searchAdministrativeDivisions('Bahia');
      expect(bahiaResults.length).toBeGreaterThan(0);
      expect(bahiaResults[0].admin1).toBe('Bahia');
      expect(bahiaResults[0].countryCode).toBe('BR');

      const codeResults = searchAdministrativeDivisions('US-CA');
      expect(codeResults.length).toBeGreaterThan(0);
      expect(codeResults[0].name).toBe('California');
    });
  });

  // 4. DIRECT GLOBE CLICK & POINT-IN-GEOMETRY IDENTIFICATION
  describe('Direct Globe Click Point-in-Geometry Identification', () => {
    it('identifies Bahia and Brazil when clicking Salvador coordinates (-12.97, -38.50)', () => {
      const detected = identifyFeatureAtCoordinates(-12.97, -38.50);
      expect(detected.region).toBeDefined();
      expect(detected.region?.name).toBe('Bahia');
      expect(detected.region?.countryCode).toBe('BR');
      expect(detected.country).toBeDefined();
      expect(detected.country?.id).toBe('brazil');
    });

    it('identifies Lazio and Italy when clicking Rome coordinates (41.90, 12.50)', () => {
      const detected = identifyFeatureAtCoordinates(41.90, 12.50);
      expect(detected.region).toBeDefined();
      expect(detected.region?.name).toBe('Lazio');
      expect(detected.country).toBeDefined();
      expect(detected.country?.iso2).toBe('IT');
    });

    it('identifies Tokyo and Japan when clicking Tokyo coordinates (35.68, 139.69)', () => {
      const detected = identifyFeatureAtCoordinates(35.68, 139.69);
      expect(detected.region).toBeDefined();
      expect(detected.region?.name).toBe('Tokyo');
      expect(detected.country).toBeDefined();
      expect(detected.country?.iso2).toBe('JP');
    });

    it('identifies country even when outside predefined administrative bounding boxes', () => {
      // Coordinate inside Argentina pampas
      const detected = identifyFeatureAtCoordinates(-38.0, -65.0);
      expect(detected.country).toBeDefined();
      expect(detected.country?.id).toBe('argentina');
    });
  });

  // 5. GEOMETRY BOUNDS & FRAMING ENGINE
  describe('Geometry Bounds & Framing Engine', () => {
    it('computes bounding box enclosing a polygon coordinate set', () => {
      const coords = [
        { latitude: 10, longitude: 20 },
        { latitude: -15, longitude: 45 },
        { latitude: 30, longitude: 10 },
      ];
      const bounds = calculateGeometryBounds(coords);
      expect(bounds.south).toBe(-15);
      expect(bounds.north).toBe(30);
      expect(bounds.west).toBe(10);
      expect(bounds.east).toBe(45);
    });

    it('computes camera altitude and rectangle for country geometry', () => {
      const geom = getCountryGeometry('BRA');
      expect(geom).not.toBeNull();
      expect(geom?.cameraAltitudeMeters).toBeGreaterThan(1000000);
      expect(geom?.bounds.west).toBeLessThan(-70);
    });

    it('computes camera altitude for administrative region geometry', () => {
      const geom = getAdministrativeGeometry('BR-BA');
      expect(geom).not.toBeNull();
      expect(geom?.cameraAltitudeMeters).toBeGreaterThan(200000);
      expect(geom?.cameraAltitudeMeters).toBeLessThan(5000000);
    });

    it('generates optimal globe framing destination from bounds', () => {
      const bounds = { west: -46.62, south: -18.35, east: -37.35, north: -8.53 };
      const frame = fitGeometryOnGlobe(bounds, { pitch: -80, duration: 2.0 });
      expect(frame.latitude).toBeCloseTo(-13.44, 1);
      expect(frame.longitude).toBeCloseTo(-41.98, 1);
      expect(frame.pitch).toBe(-80);
      expect(frame.duration).toBe(2.0);
      expect(frame.altitude).toBeGreaterThan(500000);
    });
  });

  // 6. SMART GEOGRAPHIC LOCATION MARKER SYSTEM
  describe('Smart Geographic Location Marker System', () => {
    it('manages marker lifecycle: add, update, focus, remove, and clear', () => {
      const { addMarker, updateMarker, removeMarker, clearTemporaryMarkers, focusMarker } = useMarkerStore.getState();

      // Add temporary search marker
      const marker = addMarker({
        id: 'test_marker_1',
        label: 'Rome Pin',
        category: 'search_result',
        latitude: 41.89,
        longitude: 12.51,
        visible: true,
        isTemporary: true,
      });

      expect(useMarkerStore.getState().markers.length).toBe(1);
      expect(useMarkerStore.getState().markers[0].label).toBe('Rome Pin');
      expect(useMarkerStore.getState().markers[0].color).toBe('#00E5FF'); // Cyan default

      // Focus marker
      focusMarker(marker.id);
      expect(useMarkerStore.getState().activeFocusedMarkerId).toBe('test_marker_1');

      // Update marker
      updateMarker(marker.id, { label: 'Updated Rome Pin', color: '#56D6A0' });
      expect(useMarkerStore.getState().markers[0].label).toBe('Updated Rome Pin');
      expect(useMarkerStore.getState().markers[0].color).toBe('#56D6A0');

      // Add persistent marker
      addMarker({
        id: 'test_marker_2',
        label: 'Saved Research Station',
        category: 'saved_location',
        latitude: -12.97,
        longitude: -38.50,
        visible: true,
        isTemporary: false,
      });
      expect(useMarkerStore.getState().markers.length).toBe(2);

      // Clear temporary search markers
      clearTemporaryMarkers();
      expect(useMarkerStore.getState().markers.length).toBe(1);
      expect(useMarkerStore.getState().markers[0].id).toBe('test_marker_2');

      // Remove specific marker
      removeMarker('test_marker_2');
      expect(useMarkerStore.getState().markers.length).toBe(0);
    });

    it('toggles visibility per category', () => {
      const { setMarkerVisibility } = useMarkerStore.getState();
      setMarkerVisibility('search_result', false);
      expect(useMarkerStore.getState().categoryVisibility.search_result).toBe(false);

      setMarkerVisibility('search_result', true);
      expect(useMarkerStore.getState().categoryVisibility.search_result).toBe(true);
    });
  });

  // 7. CENTRALIZED SELECTION STORE
  describe('Centralized Geographic Selection Store', () => {
    it('separates selectedCountry, selectedRegion, selectedCity, and selectedMarker', () => {
      const {
        setSelectedCountry,
        setSelectedRegion,
        setSelectedCity,
        setSelectedMarker,
        clearAllSelections,
      } = useGeographicSelectionStore.getState();

      // Country selection
      const countryGeom = getCountryGeometry('JP');
      expect(countryGeom).toBeDefined();

      setSelectedCountry({
        id: 'japan',
        name: 'Japan',
        namePt: 'Japão',
        officialName: 'State of Japan',
        iso2: 'JP',
        iso3: 'JPN',
        aliases: ['Nippon'],
        capital: 'Tokyo',
        continent: 'Asia',
        population: 125000000,
        areaKm2: 377975,
        bounds: { west: 122.9, south: 20.4, east: 153.9, north: 45.6 },
        centroid: { latitude: 36.2, longitude: 138.2 },
        description: 'Island nation in East Asia.',
        source: { provider: 'Natural Earth', sourceUrl: '', retrievedAt: '' },
      });

      expect(useGeographicSelectionStore.getState().selectedCountry?.iso2).toBe('JP');
      expect(useGeographicSelectionStore.getState().isContextPanelOpen).toBe(true);

      // Region selection replaces country as primary focus
      const bahia = GLOBAL_ADMINISTRATIVE_REGIONS[0];
      setSelectedRegion(bahia);
      expect(useGeographicSelectionStore.getState().selectedRegion?.code).toBe('BR-BA');

      // Clear all
      clearAllSelections();
      expect(useGeographicSelectionStore.getState().selectedRegion).toBeNull();
      expect(useGeographicSelectionStore.getState().selectedCountry).toBeNull();
      expect(useGeographicSelectionStore.getState().isContextPanelOpen).toBe(false);
    });
  });

  // 8. UNIVERSAL CAMERA NAVIGATION SERVICE
  describe('Universal Camera Navigation Service', () => {
    it('flies to country bounds with optimal altitude', () => {
      CameraNavigationService.flyToCountry('BRA');
      const activeFly = useExplorerStore.getState().activeFlyTo;
      expect(activeFly).not.toBeNull();
      expect(activeFly?.rectangle).toBeDefined();
      expect(activeFly?.rectangle?.west).toBeLessThan(-70);
    });

    it('flies to administrative region bounds', () => {
      CameraNavigationService.flyToRegion('BR-BA');
      const activeFly = useExplorerStore.getState().activeFlyTo;
      expect(activeFly).not.toBeNull();
      expect(activeFly?.rectangle).toBeDefined();
      expect(activeFly?.rectangle?.south).toBeCloseTo(-18.35, 1);
    });

    it('flies to city coordinates', () => {
      CameraNavigationService.flyToCity({
        id: 'rome_1',
        name: 'Rome',
        displayName: 'Rome, Italy',
        type: 'city',
        latitude: 41.8919,
        longitude: 12.5113,
        score: 100,
        source: { provider: 'Open-Meteo', sourceUrl: '', retrievedAt: '' },
      });

      const activeFly = useExplorerStore.getState().activeFlyTo;
      expect(activeFly).not.toBeNull();
      expect(activeFly?.latitude).toBe(41.8919);
      expect(activeFly?.longitude).toBe(12.5113);
    });

    it('fits generic geometry bounds', () => {
      const bounds = { west: 10, south: 20, east: 30, north: 40 };
      CameraNavigationService.fitGeometryBounds(bounds);
      const activeFly = useExplorerStore.getState().activeFlyTo;
      expect(activeFly).not.toBeNull();
      expect(activeFly?.rectangle).toEqual(bounds);
    });
  });
});
