import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as facade from '../core/services/unifiedSearchService';
import * as barrel from '../core/services/unified-search';
import {
  searchCountries,
  searchAdministrativeDivisions,
  searchGeographicFeatures,
  searchCoordinates,
  searchCities,
  searchCitiesAndLocalities,
  searchAllGeographic,
  searchGeographic,
  parseCompositeQuery,
  countryRecordToGeoLocation,
  countryToSearchResult,
  adminRegionToSearchResult,
  coordinateLocationToSearchResult,
  featureLocationToSearchResult,
  deduplicateSearchResultsById,
  rankUnifiedGeographicResults,
  rankLegacyUnifiedResults,
} from '../core/services/unified-search';
import { GLOBAL_COUNTRIES } from '../data-access/geography/countryDataset';
import { GLOBAL_ADMINISTRATIVE_REGIONS } from '../data-access/geography/administrativeDataset';
import { VERIFIED_COUNTRIES } from '../data-access/geography/naturalEarthData';
import * as openMeteoAdapter from '../data-access/weather/openMeteoAdapter';
import { GeographicSearchResult } from '../types/search';

describe('ATLAS EARTH — Phase 3: Unified Search Service Modularization', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Compatibility & Exports Integrity
  describe('1. Facade & Barrel Compatibility', () => {
    it('exports identical runtime functions from unifiedSearchService facade and unified-search barrel', () => {
      expect(facade.searchGeographic).toBe(barrel.searchGeographic);
      expect(facade.searchAllGeographic).toBe(barrel.searchAllGeographic);
      expect(facade.searchCountries).toBe(barrel.searchCountries);
      expect(facade.searchAdministrativeDivisions).toBe(barrel.searchAdministrativeDivisions);
      expect(facade.searchCities).toBe(barrel.searchCities);
      expect(facade.searchCitiesAndLocalities).toBe(barrel.searchCitiesAndLocalities);
      expect(facade.searchCoordinates).toBe(barrel.searchCoordinates);
      expect(facade.searchGeographicFeatures).toBe(barrel.searchGeographicFeatures);
      expect(facade.parseCompositeQuery).toBe(barrel.parseCompositeQuery);
      expect(facade.countryRecordToGeoLocation).toBe(barrel.countryRecordToGeoLocation);
      expect(facade.countryToSearchResult).toBe(barrel.countryToSearchResult);
      expect(facade.adminRegionToSearchResult).toBe(barrel.adminRegionToSearchResult);
    });

    it('initializes VERIFIED_COUNTRIES in naturalEarthData without circular dependency errors', () => {
      expect(VERIFIED_COUNTRIES.length).toBe(GLOBAL_COUNTRIES.length);
      expect(VERIFIED_COUNTRIES[0].category).toBe('country');
      expect(Number.isFinite(VERIFIED_COUNTRIES[0].latitude)).toBe(true);
      expect(Number.isFinite(VERIFIED_COUNTRIES[0].longitude)).toBe(true);
    });
  });

  // 2. Query Normalization & Composite Query Parsing
  describe('2. Query Normalization & Composite Parsing', () => {
    it('normalizes whitespace and distinguishes coordinates from place names', () => {
      expect(parseCompositeQuery('   ')).toEqual({
        raw: '',
        primaryToken: '',
        isCoordinate: false,
      });

      expect(parseCompositeQuery('  -12.9714, -38.5014  ')).toEqual({
        raw: '-12.9714, -38.5014',
        primaryToken: '-12.9714, -38.5014',
        isCoordinate: true,
      });
    });

    it('resolves 2-token administrative queries (e.g. "Salvador, Bahia") with parent country', () => {
      const parsed = parseCompositeQuery('Salvador, Bahia');
      expect(parsed.primaryToken).toBe('Salvador');
      expect(parsed.adminToken).toBe('Bahia');
      expect(parsed.countryToken).toBe('Brazil');
      expect(parsed.isCoordinate).toBe(false);
    });

    it('parses 3-token hierarchical queries cleanly', () => {
      const parsed = parseCompositeQuery('  Salvador ,  Bahia ,  Brasil  ');
      expect(parsed.primaryToken).toBe('Salvador');
      expect(parsed.adminToken).toBe('Bahia');
      expect(parsed.countryToken).toBe('Brasil');
    });
  });

  // 3. Individual Search Sources
  describe('3. Specialized Search Sources', () => {
    it('searches countries by ISO, accented name, alias, prefix, and substring', () => {
      expect(searchCountries('JP')[0].matchType).toBe('iso');
      expect(searchCountries('Japão')[0].matchType).toBe('exact');
      expect(searchCountries('Nippon')[0].matchType).toBe('alias');
      expect(searchCountries('Bra')[0].country.iso2).toBe('BR');

      const koreaMatches = searchCountries('Coreia');
      expect(koreaMatches).toHaveLength(2);
      expect(koreaMatches.map((m) => m.matchType)).toEqual(['ambiguous', 'ambiguous']);
    });

    it('searches administrative regions by code, name, and prefix', () => {
      const byCode = searchAdministrativeDivisions('BR-BA');
      expect(byCode[0].name).toBe('Bahia');
      expect(byCode[0].score).toBe(98);

      const byName = searchAdministrativeDivisions('Lazio');
      expect(byName[0].countryCode).toBe('IT');
      expect(byName[0].score).toBe(96);
    });

    it('searches natural Earth features and ocean trenches (excluding countries)', () => {
      const everest = searchGeographicFeatures('Everest');
      expect(everest.length).toBeGreaterThan(0);
      expect(everest[0].category).toBe('mountain');

      const mariana = searchGeographicFeatures('Mariana');
      expect(mariana.length).toBeGreaterThan(0);
      expect(mariana[0].category).toBe('trench');

      // Country entities must not leak into searchGeographicFeatures
      const brazilFeature = searchGeographicFeatures('Brazil');
      expect(brazilFeature.every((f) => f.category !== 'country')).toBe(true);
    });

    it('parses valid WGS84 coordinates and rejects out-of-range coordinates', () => {
      const valid = searchCoordinates('-15.7975, -47.8919');
      expect(valid).not.toBeNull();
      expect(valid?.latitude).toBe(-15.7975);
      expect(valid?.longitude).toBe(-47.8919);

      expect(searchCoordinates('95.0, 10.0')).toBeNull();
      expect(searchCoordinates('10.0, -185.0')).toBeNull();
      expect(searchCoordinates('not-a-coord')).toBeNull();
    });

    it('maps and filters Open-Meteo city results with composite scoring', async () => {
      vi.spyOn(openMeteoAdapter, 'searchOpenMeteoLocations').mockResolvedValue([
        {
          id: 3169070,
          name: 'Rome',
          latitude: 41.8919,
          longitude: 12.5113,
          country: 'Italy',
          country_code: 'IT',
          admin1: 'Lazio',
        },
        {
          id: 4219762,
          name: 'Rome',
          latitude: 34.257,
          longitude: -85.1646,
          country: 'United States',
          country_code: 'US',
          admin1: 'Georgia',
        },
      ]);

      const localized = await searchCitiesAndLocalities('Rome, Italy');
      expect(localized).toHaveLength(1);
      expect(localized[0].countryCode).toBe('IT');
      expect(localized[0].score).toBe(100); // 50 + 30 (exact) + 20 (country)

      const geoLocs = await searchCities('Rome, Italy');
      expect(geoLocs[0].category).toBe('city');
      expect(geoLocs[0].latitude).toBe(41.8919);
    });
  });

  // 4. Result Processors & Integrity
  describe('4. Result Mappers & Coordinate Integrity', () => {
    it('preserves exact WGS84 coordinates and bounds across all result mappers', () => {
      const brazil = GLOBAL_COUNTRIES.find((c) => c.id === 'brazil')!;
      const geoLoc = countryRecordToGeoLocation(brazil);
      expect(geoLoc.latitude).toBe(brazil.centroid.latitude);
      expect(geoLoc.longitude).toBe(brazil.centroid.longitude);
      expect(geoLoc.bounds).toEqual(brazil.bounds);

      const searchRes = countryToSearchResult(brazil, 99, 'Exact');
      expect(searchRes.type).toBe('country');
      expect(searchRes.latitude).toBe(brazil.centroid.latitude);
      expect(searchRes.bounds).toEqual(brazil.bounds);

      const region = GLOBAL_ADMINISTRATIVE_REGIONS[0];
      const regionRes = adminRegionToSearchResult(region, 95);
      expect(regionRes.latitude).toBe(region.centroid.latitude);
      expect(regionRes.longitude).toBe(region.centroid.longitude);
      expect(regionRes.bounds).toEqual(region.bounds);

      const coordLoc = searchCoordinates('35.6895, 139.6917')!;
      const coordRes = coordinateLocationToSearchResult(coordLoc);
      expect(coordRes.type).toBe('coordinates');
      expect(coordRes.latitude).toBe(35.6895);
      expect(coordRes.longitude).toBe(139.6917);

      const featureRes = featureLocationToSearchResult({
        id: 'mount_test',
        name: 'Mount Test',
        latitude: 27.9881,
        longitude: 86.925,
        category: 'mountain',
      });
      expect(featureRes.type).toBe('mountain');
      expect(featureRes.latitude).toBe(27.9881);
      expect(featureRes.longitude).toBe(86.925);
    });
  });

  // 5. Deduplication & Ranking
  describe('5. Deduplication & Ranking Rules', () => {
    const makeResult = (overrides: Partial<GeographicSearchResult>): GeographicSearchResult => ({
      id: 'item_1',
      name: 'Test',
      displayName: 'Test',
      type: 'city',
      latitude: 0,
      longitude: 0,
      score: 50,
      source: { provider: 'Test', sourceUrl: 'test', retrievedAt: '' },
      ...overrides,
    });

    it('deduplicates results by ID keeping highest-ranked entry', () => {
      const deduped = deduplicateSearchResultsById([
        makeResult({ id: 'a', score: 95 }),
        makeResult({ id: 'b', score: 85 }),
        makeResult({ id: 'a', score: 70 }),
      ]);
      expect(deduped).toHaveLength(2);
      expect(deduped[0].score).toBe(95);
    });

    it('orders composite queries with city first and standalone queries with higher score first', () => {
      const city = makeResult({ id: 'city_1', type: 'city', score: 80 });
      const country = makeResult({ id: 'country_1', type: 'country', score: 99 });

      const standalone = rankUnifiedGeographicResults({
        cityResults: [city],
        nonCityResults: [country],
        isComposite: false,
      });
      expect(standalone.results[0].id).toBe('country_1');

      const tieComposite = rankUnifiedGeographicResults({
        cityResults: [makeResult({ id: 'city_tie', type: 'city', score: 90 })],
        nonCityResults: [makeResult({ id: 'admin_tie', type: 'state', score: 90 })],
        isComposite: true,
      });
      expect(tieComposite.results[0].id).toBe('city_tie');
    });

    it('preserves legacy rankLegacyUnifiedResults ordering for composite vs standalone', () => {
      const cLoc = { id: 'c1', name: 'C', latitude: 0, longitude: 0, category: 'country' as const };
      const cityLoc = { id: 'city1', name: 'City', latitude: 1, longitude: 1, category: 'city' as const };
      const featLoc = { id: 'f1', name: 'Feat', latitude: 2, longitude: 2, category: 'mountain' as const };

      const compositeOrder = rankLegacyUnifiedResults({
        countryLocations: [cLoc],
        featureMatches: [featLoc],
        cityMatches: [cityLoc],
        isCompositeCity: true,
      });
      expect(compositeOrder[0].id).toBe('city1');

      const standaloneOrder = rankLegacyUnifiedResults({
        countryLocations: [cLoc],
        featureMatches: [featLoc],
        cityMatches: [cityLoc],
        isCompositeCity: false,
      });
      expect(standaloneOrder[0].id).toBe('c1');
    });
  });

  // 6. Source Failures, Invalid Responses & Empty States
  describe('6. Error Handling, Invalid API Responses & Empty States', () => {
    it('handles Open-Meteo network failure gracefully without breaking local results', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      vi.spyOn(openMeteoAdapter, 'searchOpenMeteoLocations').mockRejectedValue(
        new Error('Network timeout')
      );

      const cityRes = await searchCitiesAndLocalities('Tokyo');
      expect(cityRes).toEqual([]);

      // Unified search still returns country/admin match for Japan even when Open-Meteo fails
      const unified = await searchGeographic('Japan');
      expect(unified.results.length).toBeGreaterThan(0);
      expect(unified.results[0].type).toBe('country');
      expect(unified.results[0].countryCode).toBe('JP');
    });

    it('filters out invalid geocoded records with NaN or out-of-bounds coordinates', async () => {
      vi.spyOn(openMeteoAdapter, 'searchOpenMeteoLocations').mockResolvedValue([
        { id: 1, name: 'BrokenLat', latitude: Number.NaN, longitude: 10 },
        { id: 2, name: 'OutOfBounds', latitude: 120, longitude: 10 },
        { id: 3, name: 'ValidCity', latitude: -12.9714, longitude: -38.5014, country_code: 'BR' },
      ]);

      const cities = await searchCitiesAndLocalities('Salvador');
      expect(cities).toHaveLength(1);
      expect(cities[0].id).toBe('om_city_3');
    });

    it('returns clean empty structures for empty, whitespace, 1-char, or unmatched queries', async () => {
      vi.spyOn(openMeteoAdapter, 'searchOpenMeteoLocations').mockResolvedValue([]);

      const emptyUnified = await searchGeographic('   ');
      expect(emptyUnified.results).toEqual([]);
      expect(emptyUnified.totalFound).toBe(0);
      expect(emptyUnified.primaryResult).toBeUndefined();

      const emptyLegacy = await searchAllGeographic('');
      expect(emptyLegacy).toEqual({ countries: [], cities: [], features: [], allRanked: [] });

      const shortCity = await searchCitiesAndLocalities('a');
      expect(shortCity).toEqual([]);

      const noMatch = await searchGeographic('zxqwerty999nonexistent');
      expect(noMatch.results).toEqual([]);
      expect(noMatch.totalFound).toBe(0);
    });
  });
});
