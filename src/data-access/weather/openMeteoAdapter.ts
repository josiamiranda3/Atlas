import axios from 'axios';
import { WeatherData, WeatherObservation, WeatherForecastDay } from '@/types/weather';
import { resolveSafeEndpoint } from '@/core/utilities/urlSanitizer';

const FORECAST_API = resolveSafeEndpoint(
  import.meta.env.VITE_OPEN_METEO_FORECAST_ENDPOINT,
  'https://api.open-meteo.com/v1/forecast'
);
const GEOCODING_API = resolveSafeEndpoint(
  import.meta.env.VITE_OPEN_METEO_GEOCODING_ENDPOINT,
  'https://geocoding-api.open-meteo.com/v1/search'
);

export interface GeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  country_code?: string;
}

export function getWeatherDescription(code: number): string {
  switch (code) {
    case 0:
      return 'Clear Sky';
    case 1:
      return 'Mainly Clear';
    case 2:
      return 'Partly Cloudy';
    case 3:
      return 'Overcast';
    case 45:
    case 48:
      return 'Fog / Depositing Rime Fog';
    case 51:
    case 53:
    case 55:
      return 'Drizzle (Light to Dense)';
    case 56:
    case 57:
      return 'Freezing Drizzle';
    case 61:
      return 'Slight Rain';
    case 63:
      return 'Moderate Rain';
    case 65:
      return 'Heavy Rain';
    case 66:
    case 67:
      return 'Freezing Rain';
    case 71:
    case 73:
    case 75:
      return 'Snowfall';
    case 77:
      return 'Snow Grains';
    case 80:
    case 81:
    case 82:
      return 'Rain Showers';
    case 85:
    case 86:
      return 'Snow Showers';
    case 95:
      return 'Thunderstorm';
    case 96:
    case 99:
      return 'Thunderstorm with Hail';
    default:
      return 'Atmospheric Phenomenon';
  }
}

export async function searchOpenMeteoLocations(
  query: string,
  signal?: AbortSignal
): Promise<GeocodingResult[]> {
  if (!query || query.trim().length < 2) return [];

  try {
    const res = await axios.get(GEOCODING_API, {
      params: {
        name: query.trim(),
        count: 8,
        language: 'en',
        format: 'json',
      },
      timeout: 8000,
      signal,
    });

    return res.data?.results || [];
  } catch (err) {
    if (axios.isCancel(err) || (err instanceof DOMException && err.name === 'AbortError')) {
      return [];
    }
    console.error('Open-Meteo geocoding error:', err);
    return [];
  }
}

export async function fetchWeatherForLocation(
  lat: number,
  lon: number,
  locationName: string = 'Observed Coordinates',
  countryName?: string
): Promise<WeatherData> {
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    throw new Error('Invalid geographic coordinates for weather query');
  }

  try {
    const response = await axios.get(FORECAST_API, {
      params: {
        latitude: lat,
        longitude: lon,
        current: [
          'temperature_2m',
          'relative_humidity_2m',
          'apparent_temperature',
          'is_day',
          'precipitation',
          'weather_code',
          'cloud_cover',
          'surface_pressure',
          'wind_speed_10m',
          'wind_direction_10m',
        ].join(','),
        daily: [
          'weather_code',
          'temperature_2m_max',
          'temperature_2m_min',
          'precipitation_probability_max',
          'wind_speed_10m_max',
        ].join(','),
        timezone: 'auto',
      },
      timeout: 10000,
    });

    const data = response.data;
    if (!data || typeof data !== 'object' || !data.current || typeof data.current !== 'object') {
      throw new Error('Malformed Open-Meteo weather response');
    }

    const current = data.current;
    const daily = data.daily;

    const weatherCode = Number.isFinite(Number(current.weather_code)) ? Number(current.weather_code) : 0;
    const weatherDesc = getWeatherDescription(weatherCode);

    const currentObs: WeatherObservation = {
      latitude: Number.isFinite(Number(data.latitude)) ? Number(data.latitude) : lat,
      longitude: Number.isFinite(Number(data.longitude)) ? Number(data.longitude) : lon,
      locationName,
      countryName,
      elevationMeters: Number.isFinite(Number(data.elevation)) ? Number(data.elevation) : undefined,
      temperature: Number(current.temperature_2m ?? 0),
      apparentTemperature: Number(current.apparent_temperature ?? current.temperature_2m ?? 0),
      relativeHumidity: Number(current.relative_humidity_2m ?? 0),
      windSpeed: Number(current.wind_speed_10m ?? 0),
      windDirection: Number(current.wind_direction_10m ?? 0),
      precipitation: Number(current.precipitation ?? 0),
      surfacePressure: Number(current.surface_pressure ?? 1013.25),
      cloudCover: Number(current.cloud_cover ?? 0),
      weatherCode,
      weatherDescription: weatherDesc,
      isDay: current.is_day === 1,
      observedAt: current.time || new Date().toISOString(),
      source: {
        provider: 'Open-Meteo Weather Forecast API',
        sourceUrl: 'https://open-meteo.com/',
        retrievedAt: new Date().toISOString(),
        dataTimestamp: current.time,
        license: 'Attribution 4.0 International (CC BY 4.0)',
        attribution: 'Weather data by Open-Meteo.com',
      },
    };

    const forecast: WeatherForecastDay[] = [];
    if (daily && Array.isArray(daily.time)) {
      for (let i = 0; i < daily.time.length; i++) {
        const fCode = daily.weather_code?.[i] ?? 0;
        forecast.push({
          date: daily.time[i],
          weatherCode: fCode,
          weatherDescription: getWeatherDescription(fCode),
          tempMax: daily.temperature_2m_max?.[i] ?? 0,
          tempMin: daily.temperature_2m_min?.[i] ?? 0,
          precipitationProbability: daily.precipitation_probability_max?.[i] ?? 0,
          windSpeedMax: daily.wind_speed_10m_max?.[i] ?? 0,
        });
      }
    }

    return {
      current: currentObs,
      forecast,
      units: {
        temperature: '°C',
        windSpeed: 'km/h',
        precipitation: 'mm',
        pressure: 'hPa',
      },
    };
  } catch (error) {
    console.error('Open-Meteo forecast error:', error);
    throw error;
  }
}
