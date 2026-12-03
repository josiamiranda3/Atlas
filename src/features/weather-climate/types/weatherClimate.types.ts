import { CountryRecord } from '@/types/geospatial';

export interface WeatherSearchItem {
  id: string;
  type: 'country' | 'city';
  name: string;
  displayName: string;
  subtitle: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  countryRecord?: CountryRecord;
}
