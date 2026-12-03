import { GeoLocation } from '@/types/geospatial';
import { GeographicSearchResult } from '@/types/search';
import { normalizeSearchToken } from '@/data-access/geography/countryDataset';
import { searchOpenMeteoLocations, GeocodingResult } from '@/data-access/weather/openMeteoAdapter';
import { CitySearchOptions } from '../types/searchInternal.types';
import { findCountryByAnyToken, parseCompositeQuery } from '../utils/queryParser';
import { citySearchResultToGeoLocation } from '../processors/resultMappers';

/**
 * Searches cities returning strongly-typed GeographicSearchResult items with ranking.
 */
export async function searchCitiesAndLocalities(
  query: string,
  options?: CitySearchOptions
): Promise<GeographicSearchResult[]> {
  if (!query || query.trim().length < 2) return [];

  const composite = parseCompositeQuery(query);
  const cityQuery = composite.primaryToken;

  // Resolve target country code if specified in query or options
  let targetCountryCode = options?.countryCode?.toUpperCase();
  let targetCountryName: string | undefined;

  if (!targetCountryCode && composite.countryToken) {
    const matchedC = findCountryByAnyToken(composite.countryToken);
    if (matchedC) {
      targetCountryCode = matchedC.iso2;
      targetCountryName = matchedC.name;
    } else {
      targetCountryName = composite.countryToken;
    }
  }

  const targetAdmin = composite.adminToken || options?.adminFilter;

  try {
    if (options?.signal?.aborted) return [];
    const rawResults = await searchOpenMeteoLocations(cityQuery, options?.signal);
    if (options?.signal?.aborted || !rawResults || rawResults.length === 0) return [];

    const validResults = rawResults.filter(
      (r: GeocodingResult) =>
        r &&
        typeof r.name === 'string' &&
        Number.isFinite(r.latitude) &&
        Number.isFinite(r.longitude) &&
        r.latitude >= -90 &&
        r.latitude <= 90 &&
        r.longitude >= -180 &&
        r.longitude <= 180
    );

    if (validResults.length === 0) return [];

    const normalizedCityQuery = normalizeSearchToken(cityQuery);

    const mapped: GeographicSearchResult[] = validResults.map((r: GeocodingResult) => {
      let score = 50;

      const normName = normalizeSearchToken(r.name);
      const isExactCityName = normName === normalizedCityQuery;

      if (isExactCityName) score += 30;

      // Country match check
      const rCountryCode = r.country_code?.toUpperCase();
      const isCountryMatch =
        (targetCountryCode && rCountryCode === targetCountryCode) ||
        (targetCountryName &&
          normalizeSearchToken(r.country || '') === normalizeSearchToken(targetCountryName));

      if (isCountryMatch) score += 20;

      // Admin match check (e.g. Bahia for Salvador, Lazio for Rome, Île-de-France for Paris)
      if (targetAdmin && r.admin1) {
        if (normalizeSearchToken(r.admin1) === normalizeSearchToken(targetAdmin)) {
          score += 15;
        } else if (normalizeSearchToken(r.admin1).includes(normalizeSearchToken(targetAdmin))) {
          score += 8;
        }
      }

      // Format display name
      const adminPart = r.admin1 ? `, ${r.admin1}` : '';
      const countryPart = r.country ? `, ${r.country}` : '';
      const displayName = `${r.name}${adminPart}${countryPart}`;

      return {
        id: `om_city_${r.id}`,
        name: r.name,
        displayName,
        type: 'city',
        latitude: r.latitude,
        longitude: r.longitude,
        altitude: 50000,
        countryCode: r.country_code,
        countryName: r.country,
        admin1: r.admin1,
        score,
        matchReason: isCountryMatch ? 'City in Target Country' : 'Geocoded City',
        source: {
          provider: 'Open-Meteo Geocoding API',
          sourceUrl: 'https://open-meteo.com/',
          retrievedAt: new Date().toISOString(),
        },
      };
    });

    // If country filter is active, prioritize or restrict to matching countries
    if (targetCountryCode || targetCountryName) {
      mapped.sort((a, b) => b.score - a.score);
      // Filter out non-matching countries if we have verified matches
      const matchingCountryResults = mapped.filter(
        (m) =>
          (targetCountryCode && m.countryCode?.toUpperCase() === targetCountryCode) ||
          (targetCountryName &&
            normalizeSearchToken(m.countryName || '') === normalizeSearchToken(targetCountryName))
      );
      if (matchingCountryResults.length > 0) {
        return matchingCountryResults;
      }
    }

    return mapped.sort((a, b) => b.score - a.score);
  } catch (err) {
    console.warn('City geocoding error:', err);
    return [];
  }
}

/**
 * Searches city and administrative localities via Open-Meteo Geocoding.
 * Supports composite query filtering (matching country and admin1).
 */
export async function searchCities(
  query: string,
  options?: CitySearchOptions
): Promise<GeoLocation[]> {
  const searchResults = await searchCitiesAndLocalities(query, options);
  return searchResults.map(citySearchResultToGeoLocation);
}
