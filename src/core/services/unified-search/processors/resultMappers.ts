import { CountryRecord, GeoLocation } from '@/types/geospatial';
import { GeographicResultType, GeographicSearchResult } from '@/types/search';
import { AdministrativeRegion } from '@/data-access/geography/administrativeDataset';

/**
 * Converts a CountryRecord into a GeoLocation object with complete bounding coordinates.
 */
export function countryRecordToGeoLocation(country: CountryRecord): GeoLocation {
  return {
    id: `country_${country.id}`,
    name: country.name,
    displayName: `${country.namePt} (${country.name}) [${country.iso2}]`,
    latitude: country.centroid.latitude,
    longitude: country.centroid.longitude,
    countryCode: country.iso2,
    countryName: country.name,
    continent: country.continent,
    capital: country.capital,
    category: 'country',
    population: country.population,
    areaKm2: country.areaKm2,
    referenceYear: 2024,
    bounds: country.bounds,
    description: country.description,
    source: country.source,
  };
}

/**
 * Converts CountryRecord into strongly-typed GeographicSearchResult.
 */
export function countryToSearchResult(
  country: CountryRecord,
  score: number = 95,
  matchReason?: string
): GeographicSearchResult {
  return {
    id: `country_${country.id}`,
    name: country.name,
    displayName: `${country.namePt} (${country.name}) [${country.iso2}]`,
    localizedName: country.namePt,
    type: 'country',
    latitude: country.centroid.latitude,
    longitude: country.centroid.longitude,
    countryCode: country.iso2,
    countryName: country.name,
    population: country.population,
    areaKm2: country.areaKm2,
    bounds: country.bounds,
    score,
    matchReason: matchReason || 'Verified Country Entity',
    source: country.source,
  };
}

/**
 * Converts AdministrativeRegion into GeographicSearchResult.
 */
export function adminRegionToSearchResult(
  region: AdministrativeRegion,
  score: number = 90
): GeographicSearchResult {
  return {
    id: `admin_${region.id}`,
    name: region.name,
    displayName: `${region.name}, ${region.countryName} [${region.code}]`,
    localizedName: region.namePt,
    type: region.type === 'state' ? 'state' : region.type === 'province' ? 'province' : 'administrative',
    latitude: region.centroid.latitude,
    longitude: region.centroid.longitude,
    countryCode: region.countryCode,
    countryName: region.countryName,
    admin1: region.name,
    population: region.population,
    areaKm2: region.areaKm2,
    bounds: region.bounds,
    score,
    matchReason: `Administrative Region (${region.code})`,
    source: region.source,
  };
}

/**
 * Converts a coordinate GeoLocation into a strongly-typed GeographicSearchResult.
 */
export function coordinateLocationToSearchResult(coordLoc: GeoLocation): GeographicSearchResult {
  return {
    id: coordLoc.id,
    name: coordLoc.name,
    displayName: coordLoc.displayName || coordLoc.name,
    type: 'coordinates',
    latitude: coordLoc.latitude,
    longitude: coordLoc.longitude,
    altitude: 100000,
    score: 100,
    matchReason: 'Direct Coordinate Input',
    source: {
      provider: 'User Coordinate Input',
      sourceUrl: 'local',
      retrievedAt: new Date().toISOString(),
    },
  };
}

/**
 * Converts a natural/oceanic feature GeoLocation into a strongly-typed GeographicSearchResult.
 */
export function featureLocationToSearchResult(feature: GeoLocation): GeographicSearchResult {
  return {
    id: feature.id,
    name: feature.name,
    displayName: feature.displayName || feature.name,
    type: (feature.category as GeographicResultType) || 'landmark',
    latitude: feature.latitude,
    longitude: feature.longitude,
    altitude: feature.altitude || 100000,
    countryCode: feature.countryCode,
    countryName: feature.countryName,
    bounds: feature.bounds,
    score: 75,
    matchReason: 'Natural Geographic Feature',
    source: feature.source || {
      provider: 'Natural Earth / GEBCO',
      sourceUrl: 'https://naturalearthdata.com',
      retrievedAt: new Date().toISOString(),
    },
  };
}

/**
 * Converts a geocoded city GeographicSearchResult into a GeoLocation item.
 */
export function citySearchResultToGeoLocation(result: GeographicSearchResult): GeoLocation {
  return {
    id: result.id,
    name: result.name,
    displayName: result.displayName,
    latitude: result.latitude,
    longitude: result.longitude,
    altitude: result.altitude || 80000,
    category: 'city',
    countryCode: result.countryCode,
    countryName: result.countryName,
    source: result.source,
  };
}
