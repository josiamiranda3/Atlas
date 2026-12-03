import { GeographicBounds, DataProvenance } from './geospatial';

export type GeographicResultType =
  | 'country'
  | 'city'
  | 'state'
  | 'province'
  | 'administrative'
  | 'capital'
  | 'island'
  | 'mountain'
  | 'river'
  | 'lake'
  | 'desert'
  | 'landmark'
  | 'coordinates'
  | 'saved_location';

export interface GeographicSearchResult {
  id: string;
  name: string;
  displayName: string;
  localizedName?: string;
  type: GeographicResultType;
  latitude: number;
  longitude: number;
  altitude?: number;
  countryCode?: string;
  countryName?: string;
  admin1?: string; // State / Province / Region
  admin2?: string; // Municipality / County / District
  population?: number;
  elevation?: number;
  areaKm2?: number;
  bounds?: GeographicBounds;
  score: number;
  matchReason?: string;
  source: DataProvenance;
}

export interface CompositeQueryComponents {
  raw: string;
  primaryToken: string;
  adminToken?: string;
  countryToken?: string;
  isCoordinate: boolean;
}

export interface UnifiedSearchOutput {
  results: GeographicSearchResult[];
  primaryResult?: GeographicSearchResult;
  queryComponents: CompositeQueryComponents;
  totalFound: number;
}
