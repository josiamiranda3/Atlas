import { CountrySearchResult } from '@/core/services/unifiedSearchService';
import { GeoLocation } from '@/types/geospatial';
import { WeatherSearchItem } from '../types/weatherClimate.types';

/**
 * Converts Celsius temperature to the selected display unit (°C or °F).
 */
export function convertTemperature(celsius: number, unit: '°C' | '°F'): number {
  if (unit === '°F') {
    return Math.round((celsius * 9) / 5 + 32);
  }
  return Math.round(celsius);
}

/**
 * Builds weather station search items from country and city search results.
 */
export function buildWeatherSearchItems(
  countryMatches: CountrySearchResult[],
  cities: GeoLocation[],
  limit: number = 8
): WeatherSearchItem[] {
  const items: WeatherSearchItem[] = [];

  for (const cm of countryMatches) {
    const c = cm.country;
    const capLat = c.capitalCoordinates?.latitude ?? c.centroid.latitude;
    const capLon = c.capitalCoordinates?.longitude ?? c.centroid.longitude;
    items.push({
      id: `w_country_${c.id}`,
      type: 'country',
      name: c.name,
      displayName: `${c.namePt} (${c.name}) [${c.iso2}]`,
      subtitle: `Capital Station: ${c.capital}`,
      countryCode: c.iso2,
      latitude: capLat,
      longitude: capLon,
      countryRecord: c,
    });
  }

  for (const city of cities) {
    items.push({
      id: city.id,
      type: 'city',
      name: city.name,
      displayName: city.displayName || city.name,
      subtitle: `${city.countryName || 'City'} · ${city.latitude.toFixed(2)}°, ${city.longitude.toFixed(2)}°`,
      countryCode: city.countryCode,
      latitude: city.latitude,
      longitude: city.longitude,
    });
  }

  return items.slice(0, limit);
}

/**
 * Formats target location label for atmospheric queries and display.
 */
export function formatWeatherLocationLabel(item: WeatherSearchItem): string {
  return item.type === 'country'
    ? `${item.subtitle} · ${item.displayName}`
    : item.displayName;
}
