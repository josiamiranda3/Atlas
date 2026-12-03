import { CountryRecord, GeoLocation } from '@/types/geospatial';

export interface CountrySearchResult {
  country: CountryRecord;
  matchType: 'exact' | 'iso' | 'alias' | 'ambiguous' | 'prefix';
  score: number;
}

export interface UnifiedSearchResults {
  countries: CountryRecord[];
  cities: GeoLocation[];
  features: GeoLocation[];
  allRanked: GeoLocation[];
}

export interface CitySearchOptions {
  language?: string;
  count?: number;
  countryCode?: string;
  adminFilter?: string;
  signal?: AbortSignal;
}
