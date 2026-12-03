import { describe, it, expect, beforeEach } from 'vitest';
import {
  searchCountries,
  searchAllGeographic,
  countryRecordToGeoLocation,
} from '../core/services/unifiedSearchService';
import {
  getCountryByCode,
  calculateCameraDestinationForBounds,
  fitCountryOnGlobe,
  expandBoundsWithPadding,
} from '../core/services/countryBoundsService';
import { GLOBAL_COUNTRIES, normalizeSearchToken } from '../data-access/geography/countryDataset';
import { useLocationStore } from '../stores/locationStore';
import { useExplorerStore } from '../stores/explorerStore';

describe('ATLAS EARTH — Global Country Search & Geographic Bounds Engine', () => {
  beforeEach(() => {
    useLocationStore.getState().setSelectedLocation(null);
    useLocationStore.getState().setSelectedCountry(null);
    useExplorerStore.getState().clearFlyTo();
  });

  // 1. COUNTRY NAME NORMALIZATION & ALIASES
  describe('Country Name Normalization & Aliases', () => {
    it('normalizes search tokens removing accents and non-alphanumeric chars', () => {
      expect(normalizeSearchToken('Japão')).toBe('japao');
      expect(normalizeSearchToken('Coreia do Sul!')).toBe('coreia do sul');
      expect(normalizeSearchToken('Estados Unidos da América')).toBe('estados unidos da america');
      expect(normalizeSearchToken('Índia')).toBe('india');
      expect(normalizeSearchToken('Islândia')).toBe('islandia');
    });

    it('matches countries by English name, Portuguese name, and aliases', () => {
      const byEnglish = searchCountries('Japan');
      expect(byEnglish.length).toBeGreaterThan(0);
      expect(byEnglish[0].country.iso2).toBe('JP');

      const byPortuguese = searchCountries('Japão');
      expect(byPortuguese.length).toBeGreaterThan(0);
      expect(byPortuguese[0].country.iso2).toBe('JP');

      const byAlias = searchCountries('Nippon');
      expect(byAlias.length).toBeGreaterThan(0);
      expect(byAlias[0].country.iso2).toBe('JP');
    });
  });

  // 2. ISO CODE LOOKUPS
  describe('ISO 3166-1 Alpha-2 and Alpha-3 Lookups', () => {
    const testCases = [
      { iso: 'BR', expectedId: 'brazil' },
      { iso: 'BRA', expectedId: 'brazil' },
      { iso: 'AR', expectedId: 'argentina' },
      { iso: 'ARG', expectedId: 'argentina' },
      { iso: 'JP', expectedId: 'japan' },
      { iso: 'JPN', expectedId: 'japan' },
      { iso: 'KR', expectedId: 'south_korea' },
      { iso: 'KOR', expectedId: 'south_korea' },
      { iso: 'KP', expectedId: 'north_korea' },
      { iso: 'PRK', expectedId: 'north_korea' },
      { iso: 'CA', expectedId: 'canada' },
      { iso: 'CAN', expectedId: 'canada' },
      { iso: 'US', expectedId: 'usa' },
      { iso: 'USA', expectedId: 'usa' },
      { iso: 'NO', expectedId: 'norway' },
      { iso: 'NOR', expectedId: 'norway' },
      { iso: 'ID', expectedId: 'indonesia' },
      { iso: 'IDN', expectedId: 'indonesia' },
    ];

    testCases.forEach(({ iso, expectedId }) => {
      it(`finds ${expectedId} using ISO code ${iso}`, () => {
        const results = searchCountries(iso);
        expect(results.length).toBeGreaterThan(0);
        expect(results[0].country.id).toBe(expectedId);

        const direct = getCountryByCode(iso);
        expect(direct).toBeDefined();
        expect(direct?.id).toBe(expectedId);
      });
    });
  });

  // 3. REQUIRED ACCEPTANCE TESTS A to G
  describe('Required Acceptance Tests (A to G)', () => {
    // TEST A — JAPAN
    it('TEST A — JAPAN: Search for "Japão" returns Japan as country with ISO code JP', async () => {
      const results = searchCountries('Japão');
      expect(results.length).toBeGreaterThan(0);
      const top = results[0];
      expect(top.country.name).toBe('Japan');
      expect(top.country.iso2).toBe('JP');
      expect(top.country.bounds.west).toBeLessThanOrEqual(123.0); // Covers Yonaguni
      expect(top.country.bounds.north).toBeGreaterThanOrEqual(45.5); // Covers Hokkaido

      // In searchAllGeographic, Japan must be the top result, not a Brazilian locality
      const unified = await searchAllGeographic('Japão');
      expect(unified.allRanked.length).toBeGreaterThan(0);
      expect(unified.allRanked[0].category).toBe('country');
      expect(unified.allRanked[0].countryCode).toBe('JP');
    });

    // TEST B — KOREA
    it('TEST B — KOREA: Search for "Coreia" presents South Korea and North Korea as separate alternatives', async () => {
      const results = searchCountries('Coreia');
      expect(results.length).toBeGreaterThanOrEqual(2);

      const ids = results.map((r) => r.country.id);
      expect(ids).toContain('south_korea');
      expect(ids).toContain('north_korea');

      const southKorea = results.find((r) => r.country.id === 'south_korea')?.country;
      const northKorea = results.find((r) => r.country.id === 'north_korea')?.country;

      expect(southKorea?.iso2).toBe('KR');
      expect(northKorea?.iso2).toBe('KP');
      expect(southKorea?.capital).toBe('Seoul');
      expect(northKorea?.capital).toBe('Pyongyang');
    });

    // TEST C — BRAZIL
    it('TEST C — BRAZIL: Territorial bounds encompass complete northern, southern, eastern, and western extremities', () => {
      const brazil = getCountryByCode('BR');
      expect(brazil).toBeDefined();
      if (!brazil) return;

      // Extreme points of Brazil:
      // North: Monte Caburaí (+5.27°)
      // South: Arroio Chuí (-33.75°)
      // West: Serra do Divisor (-73.99°)
      // East: Ponta do Seixas (-34.79°)
      expect(brazil.bounds.north).toBeGreaterThanOrEqual(5.2);
      expect(brazil.bounds.south).toBeLessThanOrEqual(-33.7);
      expect(brazil.bounds.west).toBeLessThanOrEqual(-73.9);
      expect(brazil.bounds.east).toBeGreaterThanOrEqual(-34.8);

      const camera = fitCountryOnGlobe(brazil, { viewportWidth: 1440, viewportHeight: 900 });
      // The altitude must accommodate over 4,300 km of territory
      expect(camera.altitude).toBeGreaterThan(4000000);
      expect(camera.rectangle.north).toBeGreaterThan(brazil.bounds.north);
      expect(camera.rectangle.south).toBeLessThan(brazil.bounds.south);
    });

    // TEST D — ARGENTINA
    it('TEST D — ARGENTINA: Calculated geographic bounds cover from Jujuy (-21°) to Tierra del Fuego (-55°)', () => {
      const argentina = getCountryByCode('AR');
      expect(argentina).toBeDefined();
      if (!argentina) return;

      expect(argentina.bounds.north).toBeGreaterThanOrEqual(-22.0);
      expect(argentina.bounds.south).toBeLessThanOrEqual(-55.0);
      expect(argentina.bounds.west).toBeLessThanOrEqual(-73.5);

      const camera = fitCountryOnGlobe(argentina, { viewportWidth: 1440, viewportHeight: 900 });
      // Uses calculated geographic bounds rather than hardcoded point altitude
      expect(camera.altitude).toBeGreaterThan(3500000);
      expect(camera.rectangle.south).toBeLessThan(-55.0);
    });

    // TEST E — CANADA
    it('TEST E — CANADA: Camera framing accommodates vast latitudinal and longitudinal dimensions', () => {
      const canada = getCountryByCode('CA');
      expect(canada).toBeDefined();
      if (!canada) return;

      expect(canada.bounds.west).toBeLessThanOrEqual(-140.0);
      expect(canada.bounds.north).toBeGreaterThanOrEqual(80.0);
      expect(canada.bounds.south).toBeLessThanOrEqual(42.0);

      const camera = fitCountryOnGlobe(canada);
      expect(camera.altitude).toBeGreaterThan(6000000);
    });

    // TEST F — INDONESIA
    it('TEST F — INDONESIA: MultiPolygon archipelago extent spans over 45 degrees of longitude', () => {
      const indonesia = getCountryByCode('ID');
      expect(indonesia).toBeDefined();
      if (!indonesia) return;

      const lonSpan = indonesia.bounds.east - indonesia.bounds.west;
      expect(lonSpan).toBeGreaterThan(45); // Spans from Sumatra (95E) to Papua (141E)

      const camera = fitCountryOnGlobe(indonesia);
      expect(camera.altitude).toBeGreaterThan(3500000);
    });

    // TEST G — NORWAY
    it('TEST G — NORWAY: Country geometry spans from southern Lindesnes (57°N) to northern North Cape (71°N)', () => {
      const norway = getCountryByCode('NO');
      expect(norway).toBeDefined();
      if (!norway) return;

      expect(norway.bounds.south).toBeLessThanOrEqual(58.0);
      expect(norway.bounds.north).toBeGreaterThanOrEqual(71.0);

      const camera = fitCountryOnGlobe(norway);
      expect(camera.altitude).toBeGreaterThan(1500000);
    });
  });

  // 4. VALIDATION OF ALL 20 REQUIRED COUNTRIES
  describe('Validation of All 20 Global Countries', () => {
    const requiredCountries = [
      'brazil', 'argentina', 'japan', 'south_korea', 'north_korea',
      'usa', 'canada', 'portugal', 'spain', 'france',
      'germany', 'china', 'india', 'australia', 'new_zealand',
      'russia', 'chile', 'indonesia', 'norway', 'iceland',
    ];

    requiredCountries.forEach((id) => {
      it(`validates metadata, ISO codes, and territorial bounds for ${id}`, () => {
        const country = GLOBAL_COUNTRIES.find((c) => c.id === id);
        expect(country).toBeDefined();
        if (!country) return;

        expect(country.name).toBeTruthy();
        expect(country.namePt).toBeTruthy();
        expect(country.iso2).toMatch(/^[A-Z]{2}$/);
        expect(country.iso3).toMatch(/^[A-Z]{3}$/);
        expect(country.population).toBeGreaterThan(100000);
        expect(country.areaKm2).toBeGreaterThan(10000);

        // Bounding box validation
        expect(country.bounds.north).toBeGreaterThan(country.bounds.south);
        expect(country.bounds.east).toBeGreaterThanOrEqual(country.bounds.west);
        expect(country.bounds.north).toBeLessThanOrEqual(85);
        expect(country.bounds.south).toBeGreaterThanOrEqual(-85);

        // Camera fitting calculation
        const fit = fitCountryOnGlobe(country);
        expect(fit.altitude).toBeGreaterThan(120000);
        expect(fit.altitude).toBeLessThanOrEqual(16000000);
      });
    });
  });

  // 5. SEPARATION OF COUNTRY AND CITY SEARCHES
  describe('Country and City Search Separation', () => {
    it('prioritizes country over locality for country names', async () => {
      const res = await searchAllGeographic('Brasil');
      expect(res.allRanked.length).toBeGreaterThan(0);
      expect(res.allRanked[0].category).toBe('country');
      expect(res.allRanked[0].countryCode).toBe('BR');
    });

    it('returns city results when searching for specific cities like Salvador or Buenos Aires', async () => {
      const salvadorRes = await searchAllGeographic('Salvador');
      expect(salvadorRes.allRanked.length).toBeGreaterThan(0);
      // Salvador is not a country, so it should be categorized as a city/feature
      const isCityOrFeature = salvadorRes.allRanked.some((r) => r.category === 'city' || r.category === 'landmark');
      expect(isCityOrFeature).toBe(true);
    });
  });

  // 6. COUNTRY SELECTION STATE SYNCHRONIZATION
  describe('State Synchronization in Zustand', () => {
    it('synchronizes selectedCountry in locationStore and triggers camera flyToBounds', () => {
      const japan = getCountryByCode('JP');
      expect(japan).toBeDefined();
      if (!japan) return;

      useLocationStore.getState().setSelectedCountry(japan);
      expect(useLocationStore.getState().selectedCountry?.id).toBe('japan');

      useExplorerStore.getState().flyToBounds(japan.bounds);
      const activeFly = useExplorerStore.getState().activeFlyTo;
      expect(activeFly).not.toBeNull();
      expect(activeFly?.rectangle?.west).toBe(japan.bounds.west);
      expect(activeFly?.rectangle?.north).toBe(japan.bounds.north);
    });
  });
});
