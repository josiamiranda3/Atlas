import { GeoLocation } from '@/types/geospatial';
import { COORDINATE_QUERY_REGEX } from '../utils/queryParser';

/**
 * Parses coordinate query (e.g. "-15.7975, -47.8919") into a validated WGS84 GeoLocation.
 */
export function searchCoordinates(query: string): GeoLocation | null {
  if (!query) return null;
  const match = query.trim().match(COORDINATE_QUERY_REGEX);
  if (match) {
    const lat = parseFloat(match[1]);
    const lon = parseFloat(match[3]);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lon) &&
      lat >= -90 &&
      lat <= 90 &&
      lon >= -180 &&
      lon <= 180
    ) {
      return {
        id: `coord_${lat}_${lon}`,
        name: `Coordinates (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
        displayName: `Custom Position: ${lat.toFixed(4)}°, ${lon.toFixed(4)}°`,
        latitude: lat,
        longitude: lon,
        altitude: 100000,
        category: 'custom',
        description: 'Coordinate navigation point.',
      };
    }
  }
  return null;
}
