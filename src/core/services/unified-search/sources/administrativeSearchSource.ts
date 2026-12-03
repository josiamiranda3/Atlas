import { normalizeSearchToken } from '@/data-access/geography/countryDataset';
import { GLOBAL_ADMINISTRATIVE_REGIONS } from '@/data-access/geography/administrativeDataset';
import { GeographicSearchResult } from '@/types/search';
import { adminRegionToSearchResult } from '../processors/resultMappers';

/**
 * Searches administrative regions dataset.
 */
export function searchAdministrativeDivisions(query: string): GeographicSearchResult[] {
  if (!query || query.trim().length < 2) return [];
  const token = normalizeSearchToken(query);
  const rawQ = query.trim().toUpperCase();

  const results: GeographicSearchResult[] = [];

  for (const reg of GLOBAL_ADMINISTRATIVE_REGIONS) {
    const normName = normalizeSearchToken(reg.name);
    const normNamePt = reg.namePt ? normalizeSearchToken(reg.namePt) : '';

    if (rawQ === reg.code.toUpperCase()) {
      results.push(adminRegionToSearchResult(reg, 98));
      continue;
    }

    if (token === normName || (normNamePt && token === normNamePt)) {
      results.push(adminRegionToSearchResult(reg, 96));
      continue;
    }

    const aliasMatch = reg.aliases.some((a) => normalizeSearchToken(a) === token);
    if (aliasMatch) {
      results.push(adminRegionToSearchResult(reg, 92));
      continue;
    }

    if (normName.startsWith(token) || (normNamePt && normNamePt.startsWith(token))) {
      results.push(adminRegionToSearchResult(reg, 82));
      continue;
    }

    if (token.length >= 4 && (normName.includes(token) || (normNamePt && normNamePt.includes(token)))) {
      results.push(adminRegionToSearchResult(reg, 70));
    }
  }

  return results.sort((a, b) => b.score - a.score);
}
