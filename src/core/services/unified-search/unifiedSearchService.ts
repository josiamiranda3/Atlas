import { GeoLocation } from '@/types/geospatial';
import { GeographicSearchResult, UnifiedSearchOutput } from '@/types/search';
import { CountrySearchResult, UnifiedSearchResults } from './types/searchInternal.types';
import { parseCompositeQuery } from './utils/queryParser';
import {
  coordinateLocationToSearchResult,
  countryRecordToGeoLocation,
  countryToSearchResult,
  featureLocationToSearchResult,
} from './processors/resultMappers';
import { searchCoordinates } from './sources/coordinateSearchSource';
import { searchCountries } from './sources/countrySearchSource';
import { searchAdministrativeDivisions } from './sources/administrativeSearchSource';
import { searchGeographicFeatures } from './sources/featureSearchSource';
import { searchCities, searchCitiesAndLocalities } from './sources/cityGeocodingSource';
import { rankLegacyUnifiedResults, rankUnifiedGeographicResults } from './ranking/searchRanking';

/**
 * Unified prioritized search engine (legacy compatibility).
 * Priority:
 * 1. Coordinates (if coordinate input)
 * 2. Country matches (Exact, ISO, Alias, Ambiguous)
 * 3. Verified natural features (Mountains, Rivers, Trenches)
 * 4. Geocoded cities from Open-Meteo
 */
export async function searchAllGeographic(query: string): Promise<UnifiedSearchResults> {
  if (!query || query.trim().length === 0) {
    return { countries: [], cities: [], features: [], allRanked: [] };
  }

  // 1. Coordinate check
  const coordMatch = searchCoordinates(query);
  if (coordMatch) {
    return {
      countries: [],
      cities: [],
      features: [coordMatch],
      allRanked: [coordMatch],
    };
  }

  // Check if composite city query (e.g. "Rome, Italy", "Salvador, Bahia, Brazil")
  const composite = parseCompositeQuery(query);
  const isCompositeCity = !!composite.countryToken || !!composite.adminToken;

  // 2. Country search
  const countryResults = !isCompositeCity ? searchCountries(query) : [];
  const matchedCountries = countryResults.map((r) => r.country);
  const countryLocations = matchedCountries.map(countryRecordToGeoLocation);

  // 3. Feature search
  const featureMatches = !isCompositeCity ? searchGeographicFeatures(query) : [];

  // 4. City geocoding search
  let cityMatches: GeoLocation[] = [];
  if (query.trim().length >= 2) {
    cityMatches = await searchCities(query, { count: 6 });
  }

  const allRanked = rankLegacyUnifiedResults({
    countryLocations,
    featureMatches,
    cityMatches,
    isCompositeCity,
  });

  return {
    countries: matchedCountries,
    cities: cityMatches,
    features: featureMatches,
    allRanked,
  };
}

/**
 * Primary strongly-typed Unified Search Engine implementing the full GIS ranking architecture.
 */
export async function searchGeographic(
  query: string,
  options?: { signal?: AbortSignal }
): Promise<UnifiedSearchOutput> {
  if (!query || query.trim().length === 0 || options?.signal?.aborted) {
    return {
      results: [],
      queryComponents: { raw: '', primaryToken: '', isCoordinate: false },
      totalFound: 0,
    };
  }

  const queryComponents = parseCompositeQuery(query);

  // 1. Coordinate Check
  if (queryComponents.isCoordinate) {
    const coordLoc = searchCoordinates(query);
    if (coordLoc) {
      const coordResult = coordinateLocationToSearchResult(coordLoc);
      return {
        results: [coordResult],
        primaryResult: coordResult,
        queryComponents,
        totalFound: 1,
      };
    }
  }

  const isComposite = !!queryComponents.countryToken || !!queryComponents.adminToken;
  const nonCityResults: GeographicSearchResult[] = [];

  // 2. City Geocoding
  const cityResults = await searchCitiesAndLocalities(query, { signal: options?.signal });
  if (options?.signal?.aborted) {
    return {
      results: [],
      queryComponents,
      totalFound: 0,
    };
  }

  // 3. Country Matching (if not explicitly a city-in-country query)
  let countryResults: CountrySearchResult[] = [];
  if (!isComposite) {
    countryResults = searchCountries(query);
    for (const c of countryResults) {
      nonCityResults.push(
        countryToSearchResult(c.country, c.score, `Country Match (${c.matchType})`)
      );
    }
  }

  // 4. Administrative Region Matching
  const adminMatches = searchAdministrativeDivisions(queryComponents.primaryToken);
  for (const adm of adminMatches) {
    nonCityResults.push(adm);
  }

  // 5. Geographic Features
  const features = searchGeographicFeatures(queryComponents.primaryToken);
  for (const f of features) {
    nonCityResults.push(featureLocationToSearchResult(f));
  }

  // 6. Ranking & ID Deduplication
  const { results, totalFound } = rankUnifiedGeographicResults({
    cityResults,
    nonCityResults,
    isComposite,
    limit: 12,
  });

  return {
    results,
    primaryResult: results[0],
    queryComponents,
    totalFound,
  };
}
