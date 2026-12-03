import { GeoLocation } from '@/types/geospatial';
import { GeographicSearchResult } from '@/types/search';

/**
 * Deduplicates search results by ID while preserving existing ranking order.
 */
export function deduplicateSearchResultsById(
  results: GeographicSearchResult[]
): GeographicSearchResult[] {
  const seen = new Set<string>();
  const deduplicated: GeographicSearchResult[] = [];
  for (const item of results) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      deduplicated.push(item);
    }
  }
  return deduplicated;
}

/**
 * Orders and deduplicates unified search results according to composite vs standalone priority.
 */
export function rankUnifiedGeographicResults(params: {
  cityResults: GeographicSearchResult[];
  nonCityResults: GeographicSearchResult[];
  isComposite: boolean;
  limit?: number;
}): { results: GeographicSearchResult[]; totalFound: number } {
  const { cityResults, nonCityResults, isComposite, limit = 12 } = params;

  const combined: GeographicSearchResult[] = isComposite
    ? [...cityResults, ...nonCityResults]
    : [...nonCityResults, ...cityResults];

  combined.sort((a, b) => b.score - a.score);

  const deduplicated = deduplicateSearchResultsById(combined);

  return {
    results: deduplicated.slice(0, limit),
    totalFound: deduplicated.length,
  };
}

/**
 * Legacy ranking prioritization for searchAllGeographic compatibility.
 */
export function rankLegacyUnifiedResults(params: {
  countryLocations: GeoLocation[];
  featureMatches: GeoLocation[];
  cityMatches: GeoLocation[];
  isCompositeCity: boolean;
}): GeoLocation[] {
  const { countryLocations, featureMatches, cityMatches, isCompositeCity } = params;

  if (isCompositeCity) {
    return [...cityMatches.slice(0, 8), ...countryLocations, ...featureMatches.slice(0, 2)].slice(0, 10);
  }

  return [...countryLocations, ...featureMatches.slice(0, 4), ...cityMatches.slice(0, 6)].slice(0, 10);
}
