import { DataProvenance } from './geospatial';

export interface WeatherObservation {
  latitude: number;
  longitude: number;
  locationName: string;
  countryName?: string;
  elevationMeters?: number;
  temperature: number; // Celsius
  apparentTemperature: number;
  relativeHumidity: number; // %
  windSpeed: number; // km/h
  windDirection: number; // degrees
  precipitation: number; // mm
  surfacePressure: number; // hPa
  cloudCover: number; // %
  weatherCode: number;
  weatherDescription: string;
  isDay: boolean;
  observedAt: string;
  source: DataProvenance;
}

export interface WeatherForecastDay {
  date: string;
  weatherCode: number;
  weatherDescription: string;
  tempMax: number;
  tempMin: number;
  precipitationProbability: number;
  windSpeedMax: number;
}

export interface WeatherData {
  current: WeatherObservation;
  forecast: WeatherForecastDay[];
  units: {
    temperature: '°C' | '°F';
    windSpeed: 'km/h' | 'mph' | 'm/s';
    precipitation: 'mm' | 'in';
    pressure: 'hPa' | 'inHg';
  };
}
