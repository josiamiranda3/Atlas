import { GeoLocation } from '@/types/geospatial';
import { normalizeSearchToken } from '@/data-access/geography/countryDataset';
import { ALL_VERIFIED_FEATURES } from '@/data-access/geography/naturalEarthData';
import { VERIFIED_OCEAN_TRENCHES } from '@/data-access/geography/oceanData';

/**
 * Searches geographic features (mountains, rivers, trenches, deserts).
 */
export function searchGeographicFeatures(query: string): GeoLocation[] {
  if (!query || query.trim().length < 2) return [];
  const token = normalizeSearchToken(query);

  const naturalFeatures = ALL_VERIFIED_FEATURES.filter((f) => f.category !== 'country');
  const allFeatures = [...naturalFeatures, ...VERIFIED_OCEAN_TRENCHES];

  return allFeatures.filter((f) => {
    const normName = normalizeSearchToken(f.name);
    const normDisplay = normalizeSearchToken(f.displayName || '');
    return normName.includes(token) || normDisplay.includes(token);
  });
}
