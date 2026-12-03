import type * as GeoJSON from 'geojson';

export interface DataProvenance {
  provider: string;
  sourceUrl: string;
  retrievedAt: string;
  dataTimestamp?: string;
  license?: string;
  attribution?: string;
}

export interface GeoCoordinates {
  latitude: number;
  longitude: number;
  altitude?: number;
}

export interface GeographicBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface CountryRecord {
  id: string;
  name: string;
  namePt: string;
  officialName: string;
  iso2: string;
  iso3: string;
  aliases: string[];
  capital: string;
  capitalCoordinates?: { latitude: number; longitude: number };
  continent: string;
  population: number;
  areaKm2: number;
  bounds: GeographicBounds;
  centroid: { latitude: number; longitude: number };
  geometry?: GeoJSON.Polygon | GeoJSON.MultiPolygon;
  description: string;
  descriptionPt?: string;
  source: DataProvenance;
}

export interface GeoLocation {
  id: string;
  name: string;
  displayName?: string;
  latitude: number;
  longitude: number;
  altitude?: number;
  heading?: number;
  pitch?: number;
  countryCode?: string;
  countryName?: string;
  continent?: string;
  capital?: string;
  category: 'country' | 'city' | 'mountain' | 'river' | 'ocean' | 'trench' | 'landmark' | 'custom';
  population?: number;
  referenceYear?: number;
  areaKm2?: number;
  description?: string;
  bounds?: GeographicBounds;
  source?: DataProvenance;
}

export interface CameraState {
  latitude: number;
  longitude: number;
  altitude: number; // meters
  heading: number; // degrees
  pitch: number; // degrees
  roll: number;
}

export interface MeasurementPoint {
  id: string;
  latitude: number;
  longitude: number;
  altitude?: number;
}

export interface ActiveMeasurement {
  id: string;
  type: 'distance' | 'area';
  points: MeasurementPoint[];
  totalDistanceMeters: number;
  totalAreaM2?: number;
  unit: 'metric' | 'imperial';
  createdAt: string;
  label?: string;
}
