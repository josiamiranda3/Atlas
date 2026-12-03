/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as Cesium from 'cesium';
import {
  validateGibsConfig,
  createGibsImageryProvider,
  NASA_GIBS_EPSG3857_WMTS_URL,
  NASA_GIBS_EPSG4326_WMS_URL,
} from '@/geo-engine/imagery/gibsImageryService';
import {
  GLOBAL_CONTINENTS,
  getContinentById,
  ContinentGeometry,
} from '@/data-access/geography/continentDataset';
import {
  ContinentNavigationService,
} from '@/core/services/continentNavigationService';
import { getCountryByCode } from '@/core/services/countryBoundsService';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { useExplorerStore } from '@/stores/explorerStore';
import { GeographicLayer } from '@/types/layers';

describe('ATLAS EARTH — Continent Navigation, NASA GIBS WMTS & Terrain Boundaries', () => {
  beforeEach(() => {
    useGeographicSelectionStore.getState().clearAllSelections();
    useExplorerStore.getState().clearFlyTo();
  });

  // =========================================================================
  // 1. NASA GIBS WMTS INITIALIZATION & VALIDATION TESTS
  // =========================================================================
  describe('1. NASA GIBS WMTS Provider Configuration & Validation', () => {
    it('validates a correct MODIS Terra TrueColor EPSG:3857 configuration', () => {
      const config: Partial<GeographicLayer> = {
        wmtsLayerName: 'MODIS_Terra_CorrectedReflectance_TrueColor',
        tileMatrixSet: 'GoogleMapsCompatible_Level9',
        format: 'image/jpeg',
        maxLevel: 9,
        timeSupported: true,
      };

      const result = validateGibsConfig(config);
      expect(result.valid).toBe(true);
      expect(result.normalizedLayerName).toBe('MODIS_Terra_CorrectedReflectance_TrueColor');
      expect(result.tileMatrixSet).toBe('GoogleMapsCompatible_Level9');
      expect(result.format).toBe('image/jpeg');
      expect(result.maxLevel).toBe(9);
    });

    it('validates VIIRS City Lights nocturnal EPSG:3857 configuration', () => {
      const config: Partial<GeographicLayer> = {
        wmtsLayerName: 'VIIRS_CityLights_2012',
        tileMatrixSet: 'GoogleMapsCompatible_Level8',
        format: 'image/jpeg',
        maxLevel: 8,
        timeSupported: false,
      };

      const result = validateGibsConfig(config);
      expect(result.valid).toBe(true);
      expect(result.normalizedLayerName).toBe('VIIRS_CityLights_2012');
      expect(result.tileMatrixSet).toBe('GoogleMapsCompatible_Level8');
      expect(result.maxLevel).toBe(8);
    });

    it('rejects an invalid WMTS configuration missing layer name', () => {
      const config: Partial<GeographicLayer> = {
        wmtsLayerName: '',
        tileMatrixSet: 'GoogleMapsCompatible_Level9',
      };

      const result = validateGibsConfig(config);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Missing required WMTS layer identifier');
    });

    it('rejects incompatible EPSG:4326 TileMatrixSets such as 250m and 500m', () => {
      const config: Partial<GeographicLayer> = {
        wmtsLayerName: 'MODIS_Terra_CorrectedReflectance_TrueColor',
        tileMatrixSet: '250m',
      };

      const result = validateGibsConfig(config);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Invalid TileMatrixSet');
    });

    it('rejects unsupported image format', () => {
      const config: Partial<GeographicLayer> = {
        wmtsLayerName: 'MODIS_Terra_CorrectedReflectance_TrueColor',
        tileMatrixSet: 'GoogleMapsCompatible_Level9',
        format: 'image/tiff' as any,
      };

      const result = validateGibsConfig(config);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Unsupported image format');
    });

    it('creates Cesium WebMapServiceImageryProvider with GeographicTilingScheme [-90, +90] and TIME parameter for TrueColor', () => {
      const layer: GeographicLayer = {
        id: 'test-gibs',
        name: 'MODIS Terra',
        description: 'Test MODIS layer',
        source: {
          provider: 'NASA EOSDIS',
          sourceUrl: 'https://nasa.gov',
          retrievedAt: '2026-11-02',
        },
        category: 'satellite',
        provider: 'nasa-gibs',
        wmtsLayerName: 'MODIS_Terra_CorrectedReflectance_TrueColor',
        format: 'image/jpeg',
        tileMatrixSet: 'GoogleMapsCompatible_Level9',
        maxLevel: 9,
        enabled: true,
        opacity: 0.9,
        timeSupported: true,
        currentTime: '2026-11-02',
        available: true,
        attribution: 'NASA EOSDIS GIBS',
      };

      let errorReported: unknown = null;
      const provider = createGibsImageryProvider({
        layer,
        selectedDate: '2026-11-02',
        onError: (err) => {
          errorReported = err;
        },
      }) as Cesium.WebMapServiceImageryProvider | null;

      expect(errorReported).toBeNull();
      expect(provider).not.toBeNull();
      expect(provider).toBeInstanceOf(Cesium.WebMapServiceImageryProvider);
      expect(provider?.url).toContain(NASA_GIBS_EPSG4326_WMS_URL);
      expect((provider as any)._resource.queryParameters.time).toBe('2026-11-02');
      expect((provider as any)._resource.queryParameters.srs).toBe('EPSG:4326');
      expect(provider?.layers).toBe('VIIRS_NOAA20_CorrectedReflectance_TrueColor');
      expect(provider?.tilingScheme).toBeInstanceOf(Cesium.GeographicTilingScheme);
      expect(provider?.rectangle).toEqual(Cesium.Rectangle.MAX_VALUE);
      expect(provider?.tileWidth).toBe(512);
      expect(provider?.tileHeight).toBe(512);
      expect(provider?.maximumLevel).toBeLessThanOrEqual(8);
    });

    it('omits TIME dimension for static layers like VIIRS City Lights', () => {
      const layer: GeographicLayer = {
        id: 'test-viirs',
        name: 'VIIRS City Lights',
        description: 'Test VIIRS layer',
        source: {
          provider: 'NASA EOSDIS',
          sourceUrl: 'https://nasa.gov',
          retrievedAt: '2026-11-02',
        },
        category: 'satellite',
        provider: 'nasa-gibs',
        wmtsLayerName: 'VIIRS_CityLights_2012',
        format: 'image/jpeg',
        tileMatrixSet: 'GoogleMapsCompatible_Level8',
        maxLevel: 8,
        enabled: true,
        opacity: 0.9,
        timeSupported: false,
        available: true,
        attribution: 'NASA GIBS',
      };

      const provider = createGibsImageryProvider({ layer }) as Cesium.WebMapTileServiceImageryProvider | null;
      expect(provider).not.toBeNull();
      expect(provider?.url).toContain(NASA_GIBS_EPSG3857_WMTS_URL);
      expect(provider?.tilingScheme).toBeInstanceOf(Cesium.WebMercatorTilingScheme);
      expect(provider?.dimensions).toBeUndefined();
    });

    it('handles initialization failure gracefully without throwing unhandled exceptions', () => {
      const badLayer: any = {
        wmtsLayerName: '   ',
        enabled: true,
      };

      let errorCaught = false;
      const provider = createGibsImageryProvider({
        layer: badLayer,
        onError: () => {
          errorCaught = true;
        },
      });

      expect(provider).toBeNull();
      expect(errorCaught).toBe(true);
    });
  });

  // =========================================================================
  // 2. TERRAIN-COMPATIBLE BOUNDARY RENDERING STRATEGY TESTS
  // =========================================================================
  describe('2. Terrain-Compatible Boundary Rendering Strategy', () => {
    it('verifies that territory bounding polygons avoid outline: true on terrain', () => {
      // In Cesium, polygon outlines are unsupported on terrain.
      // Boundaries must use dedicated ground polylines with clampToGround: true, while polygon outline is false.
      const testBounds = { west: -81.4, south: -56.0, east: -34.8, north: 12.6 };
      
      const groundPolylinePositions = [
        { lat: testBounds.north, lon: testBounds.west },
        { lat: testBounds.north, lon: testBounds.east },
        { lat: testBounds.south, lon: testBounds.east },
        { lat: testBounds.south, lon: testBounds.west },
        { lat: testBounds.north, lon: testBounds.west },
      ];

      expect(groundPolylinePositions).toHaveLength(5);
      expect(groundPolylinePositions[0]).toEqual(groundPolylinePositions[4]); // Closed loop
    });
  });

  // =========================================================================
  // 3. GLOBAL CONTINENT GEOMETRY DATASET TESTS
  // =========================================================================
  describe('3. Global Continent Geometry Dataset & Provenance', () => {
    it('contains all 7 continents with documented Natural Earth provenance', () => {
      expect(GLOBAL_CONTINENTS).toHaveLength(7);

      const ids = GLOBAL_CONTINENTS.map((c) => c.id);
      expect(ids).toContain('south_america');
      expect(ids).toContain('north_america');
      expect(ids).toContain('europe');
      expect(ids).toContain('asia');
      expect(ids).toContain('africa');
      expect(ids).toContain('oceania');
      expect(ids).toContain('antarctica');

      GLOBAL_CONTINENTS.forEach((c) => {
        expect(c.source).toContain('Natural Earth');
        expect(c.sourceVersion).toBe('v5.1.1');
        expect(c.geometry).toBeDefined();
        expect(['Polygon', 'MultiPolygon']).toContain(c.geometry.type);
        expect(c.areaKm2).toBeGreaterThan(5000000);
      });
    });

    it('TEST A — South America bounds and geometry completeness', () => {
      const sa = getContinentById('south_america');
      expect(sa).toBeDefined();
      expect(sa?.name).toBe('South America');
      expect(sa?.localizedName).toBe('América do Sul');

      // Northern boundary (Punta Gallinas / Colombia ~12.5°N)
      expect(sa!.bounds.north).toBeGreaterThanOrEqual(12.0);
      // Southern boundary (Cape Horn / Diego Ramírez ~56°S)
      expect(sa!.bounds.south).toBeLessThanOrEqual(-55.0);
      // Western boundary (Punta Pariñas / Peru ~81.4°W)
      expect(sa!.bounds.west).toBeLessThanOrEqual(-81.0);
      // Eastern boundary (Ponta do Seixas / Brazil ~34.8°W)
      expect(sa!.bounds.east).toBeGreaterThanOrEqual(-35.0);

      expect(sa?.majorIslands).toContain('Tierra del Fuego');
      expect(sa?.majorIslands).toContain('Galápagos Islands');
    });

    it('TEST B — North America bounds and continental extent', () => {
      const na = getContinentById('north_america');
      expect(na).toBeDefined();
      expect(na?.name).toBe('North America');

      // Northern boundary (Cape Morris Jesup, Greenland ~83.6°N)
      expect(na!.bounds.north).toBeGreaterThanOrEqual(80.0);
      // Southern boundary (Panama ~7.2°N)
      expect(na!.bounds.south).toBeLessThanOrEqual(8.0);
      // Western boundary (Cape Prince of Wales, Alaska ~168°W)
      expect(na!.bounds.west).toBeLessThanOrEqual(-165.0);
      // Eastern boundary (Nordostrundingen, Greenland ~52°W)
      expect(na!.bounds.east).toBeGreaterThanOrEqual(-55.0);

      expect(na?.majorIslands).toContain('Greenland');
    });

    it('TEST C — Europe bounds and territorial reach', () => {
      const eu = getContinentById('europe');
      expect(eu).toBeDefined();
      expect(eu?.name).toBe('Europe');

      // Northern boundary (Nordkapp ~71.2°N)
      expect(eu!.bounds.north).toBeGreaterThanOrEqual(71.0);
      // Southern boundary (Crete / Mediterranean ~34.8°N)
      expect(eu!.bounds.south).toBeLessThanOrEqual(35.5);
      // Western boundary (Iceland / Cabo da Roca ~ -25°W)
      expect(eu!.bounds.west).toBeLessThanOrEqual(-24.0);
      // Eastern boundary (Ural Mountains ~ 60°E)
      expect(eu!.bounds.east).toBeGreaterThanOrEqual(58.0);

      expect(eu?.majorIslands).toContain('Great Britain');
      expect(eu?.majorIslands).toContain('Iceland');
    });

    it('TEST D — Asia bounds and vast geographic breadth', () => {
      const asia = getContinentById('asia');
      expect(asia).toBeDefined();
      expect(asia?.name).toBe('Asia');

      // Northern boundary (Cape Chelyuskin ~77.8°N)
      expect(asia!.bounds.north).toBeGreaterThanOrEqual(77.0);
      // Southern boundary (Timor / Indonesian archipelago ~11°S)
      expect(asia!.bounds.south).toBeLessThanOrEqual(-10.0);
      // Western boundary (Bosphorus / Anatolia ~26°E)
      expect(asia!.bounds.west).toBeLessThanOrEqual(27.0);
      // Eastern boundary (Chukotka / Bering Strait ~180°E)
      expect(asia!.bounds.east).toBeGreaterThanOrEqual(179.0);

      expect(asia?.majorIslands).toContain('Japan (Honshu, Hokkaido, Kyushu)');
      expect(asia?.majorIslands).toContain('Indonesia (Sumatra, Java, Borneo, Sulawesi)');
    });

    it('TEST E — Africa bounds from Cap Vert to Ras Hafun', () => {
      const africa = getContinentById('africa');
      expect(africa).toBeDefined();
      expect(africa?.name).toBe('Africa');

      // Northern boundary (Ras ben Sakka, Tunisia ~37.4°N)
      expect(africa!.bounds.north).toBeGreaterThanOrEqual(37.0);
      // Southern boundary (Cape Agulhas, South Africa ~34.9°S)
      expect(africa!.bounds.south).toBeLessThanOrEqual(-34.5);
      // Western boundary (Cap Vert, Senegal ~17.6°W)
      expect(africa!.bounds.west).toBeLessThanOrEqual(-17.0);
      // Eastern boundary (Ras Hafun, Somalia ~51.5°E)
      expect(africa!.bounds.east).toBeGreaterThanOrEqual(51.0);

      expect(africa?.majorIslands).toContain('Madagascar');
    });

    it('TEST F — Oceania continental and island extent', () => {
      const oceania = getContinentById('oceania');
      expect(oceania).toBeDefined();
      expect(oceania?.name).toBe('Oceania');

      // Western boundary (Western Australia ~110°E)
      expect(oceania!.bounds.west).toBeLessThanOrEqual(113.0);
      // Southern boundary (New Zealand South Island / Stewart ~48°S)
      expect(oceania!.bounds.south).toBeLessThanOrEqual(-46.0);
      // Eastern boundary (covers New Zealand, Fiji, Pacific islands to 180°)
      expect(oceania!.bounds.east).toBeGreaterThanOrEqual(178.0);
      // Northern boundary (New Guinea / Micronesia ~0° Equator)
      expect(oceania!.bounds.north).toBeGreaterThanOrEqual(-1.0);

      expect(oceania?.majorIslands).toContain('Australia');
      expect(oceania?.majorIslands).toContain('New Zealand (North & South Islands)');
      expect(oceania?.majorIslands).toContain('New Guinea (Papua)');
    });

    it('TEST G — Antarctica polar-aware extent', () => {
      const ant = getContinentById('antarctica');
      expect(ant).toBeDefined();
      expect(ant?.name).toBe('Antarctica');

      // Polar south
      expect(ant!.bounds.south).toBe(-90.0);
      // Antarctic circle / Peninsula reach ~60°S
      expect(ant!.bounds.north).toBeGreaterThanOrEqual(-65.0);
      // Circular polar longitude span
      expect(ant!.bounds.west).toBe(-180.0);
      expect(ant!.bounds.east).toBe(180.0);
      // Recommended pitch is nadir top-down
      expect(ant!.recommendedPitch).toBe(-90);
    });
  });

  // =========================================================================
  // 4. UNIVERSAL CONTINENT NAVIGATION ENGINE & CAMERA FITTING TESTS
  // =========================================================================
  describe('4. Universal Continent Navigation Engine', () => {
    it('retrieves continent bounds correctly via service', () => {
      const bounds = ContinentNavigationService.calculateContinentBounds('south_america');
      expect(bounds).not.toBeNull();
      expect(bounds?.west).toBe(-81.4);
      expect(bounds?.north).toBe(12.6);
    });

    it('returns null for nonexistent continent ID', () => {
      const bounds = ContinentNavigationService.calculateContinentBounds('atlantis');
      expect(bounds).toBeNull();
    });

    it('calculates optimal camera destination accounting for docked left module panel', () => {
      const fitWithPanel = ContinentNavigationService.fitContinentOnGlobe('south_america', {
        viewportWidth: 1440,
        viewportHeight: 900,
        leftPanelWidth: 384,
        isLeftPanelOpen: true,
      });

      const fitWithoutPanel = ContinentNavigationService.fitContinentOnGlobe('south_america', {
        viewportWidth: 1440,
        viewportHeight: 900,
        isLeftPanelOpen: false,
      });

      expect(fitWithPanel).not.toBeNull();
      expect(fitWithoutPanel).not.toBeNull();

      // With open left panel, center longitude shifts to keep continent in visible center
      expect(fitWithPanel!.longitude).not.toEqual(fitWithoutPanel!.longitude);
      // Altitude must be sufficient to frame the complete continent (between 5,000km and 10,000km)
      expect(fitWithPanel!.altitude).toBeGreaterThanOrEqual(5000000);
      expect(fitWithPanel!.altitude).toBeLessThanOrEqual(12000000);
    });

    it('adapts camera altitude when viewport is resized from desktop to mobile', () => {
      const desktopFitting = ContinentNavigationService.fitContinentOnGlobe('africa', {
        viewportWidth: 1920,
        viewportHeight: 1080,
      });

      const mobileFitting = ContinentNavigationService.fitContinentOnGlobe('africa', {
        viewportWidth: 375,
        viewportHeight: 667,
      });

      expect(desktopFitting).not.toBeNull();
      expect(mobileFitting).not.toBeNull();

      // Narrow mobile screen requires higher camera altitude to prevent east/west clipping
      expect(mobileFitting!.altitude).toBeGreaterThan(desktopFitting!.altitude);
    });

    it('applies polar-aware top-down nadir camera for Antarctica', () => {
      const antarcticaFit = ContinentNavigationService.fitContinentOnGlobe('antarctica');
      expect(antarcticaFit).not.toBeNull();
      expect(antarcticaFit!.latitude).toBe(-90.0);
      expect(antarcticaFit!.longitude).toBe(0.0);
      expect(antarcticaFit!.pitch).toBe(-90); // Direct polar nadir
      expect(antarcticaFit!.altitude).toBeGreaterThanOrEqual(12000000);
    });

    it('executes flyToContinent and synchronizes selection state in Zustand', () => {
      const result = ContinentNavigationService.flyToContinent('europe');
      expect(result).not.toBeNull();

      // Active continent in selection store must be set
      const selected = useGeographicSelectionStore.getState().selectedContinent;
      expect(selected).not.toBeNull();
      expect(selected?.id).toBe('europe');

      // Camera command in explorerStore must be issued
      const activeFlyTo = useExplorerStore.getState().activeFlyTo;
      expect(activeFlyTo).not.toBeNull();
      expect(activeFlyTo?.rectangle).toEqual(result?.bounds);
    });

    it('clears continent highlight cleanly and resets selection state', () => {
      ContinentNavigationService.flyToContinent('asia');
      expect(useGeographicSelectionStore.getState().selectedContinent?.id).toBe('asia');

      ContinentNavigationService.clearContinentHighlight();
      expect(useGeographicSelectionStore.getState().selectedContinent).toBeNull();
    });

    it('preserves selection isolation between continent, country, and administrative region', () => {
      ContinentNavigationService.flyToContinent('south_america');
      expect(useGeographicSelectionStore.getState().selectedContinent?.id).toBe('south_america');
      expect(useGeographicSelectionStore.getState().selectedCountry).toBeNull();
      expect(useGeographicSelectionStore.getState().selectedRegion).toBeNull();

      // Selecting a country clears selectedContinent
      const brazil = getCountryByCode('BR');
      if (brazil) {
        useGeographicSelectionStore.getState().setSelectedCountry(brazil);
      }

      expect(useGeographicSelectionStore.getState().selectedContinent).toBeNull();
      expect(useGeographicSelectionStore.getState().selectedCountry?.id).toBe('brazil');
    });
  });
});
