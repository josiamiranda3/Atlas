import { GLOBAL_COUNTRIES, normalizeSearchToken } from '@/data-access/geography/countryDataset';
import { CountrySearchResult } from '../types/searchInternal.types';

/**
 * Searches the centralized country dataset using prioritized matching strategies.
 */
export function searchCountries(query: string): CountrySearchResult[] {
  if (!query || query.trim().length === 0) return [];
  const rawQ = query.trim().toUpperCase();
  const token = normalizeSearchToken(query);

  if (!token && rawQ.length < 2) return [];

  const results: CountrySearchResult[] = [];

  // Special Ambiguous Case Handling: "Coreia" or "Korea"
  if (token === 'coreia' || token === 'korea') {
    const southKorea = GLOBAL_COUNTRIES.find((c) => c.id === 'south_korea');
    const northKorea = GLOBAL_COUNTRIES.find((c) => c.id === 'north_korea');
    if (southKorea) {
      results.push({ country: southKorea, matchType: 'ambiguous', score: 98 });
    }
    if (northKorea) {
      results.push({ country: northKorea, matchType: 'ambiguous', score: 97 });
    }
    return results;
  }

  for (const country of GLOBAL_COUNTRIES) {
    const normName = normalizeSearchToken(country.name);
    const normNamePt = normalizeSearchToken(country.namePt);

    // 1. Exact ISO Code (Highest Priority for 2/3 letter queries)
    if (rawQ === country.iso2 || rawQ === country.iso3) {
      results.push({ country, matchType: 'iso', score: 100 });
      continue;
    }

    // 2. Exact Name or Portuguese Name
    if (token === normName || token === normNamePt) {
      results.push({ country, matchType: 'exact', score: 99 });
      continue;
    }

    // 3. Exact Alias match
    const aliasExact = country.aliases.some((a) => normalizeSearchToken(a) === token);
    if (aliasExact) {
      results.push({ country, matchType: 'alias', score: 95 });
      continue;
    }

    // 4. Starts-with prefix match (e.g. "Jap" -> Japan/Japão, "Arg" -> Argentina, "Bra" -> Brasil)
    if (normName.startsWith(token) || normNamePt.startsWith(token)) {
      results.push({ country, matchType: 'prefix', score: 85 });
      continue;
    }

    // 5. Alias starts-with match
    const aliasPrefix = country.aliases.some((a) => normalizeSearchToken(a).startsWith(token));
    if (aliasPrefix && token.length >= 3) {
      results.push({ country, matchType: 'alias', score: 80 });
      continue;
    }

    // 6. Substring match
    if (token.length >= 4 && (normName.includes(token) || normNamePt.includes(token))) {
      results.push({ country, matchType: 'prefix', score: 70 });
    }
  }

  // Sort by score descending
  return results.sort((a, b) => b.score - a.score);
}
