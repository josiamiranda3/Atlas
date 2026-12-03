import { create } from 'zustand';
import { WeatherData, WeatherObservation } from '@/types/weather';

interface WeatherState {
  targetLocation: {
    name: string;
    latitude: number;
    longitude: number;
  } | null;
  selectedObservation: WeatherObservation | null;
  forecastData: WeatherData | null;
  temperatureUnit: '°C' | '°F';
  speedUnit: 'km/h' | 'mph';
  isLoading: boolean;
  errorMessage: string | null;

  setTargetLocation: (location: { name: string; latitude: number; longitude: number } | null) => void;
  setSelectedObservation: (obs: WeatherObservation | null) => void;
  setForecastData: (data: WeatherData | null) => void;
  setTemperatureUnit: (unit: '°C' | '°F') => void;
  setSpeedUnit: (unit: 'km/h' | 'mph') => void;
  setLoading: (loading: boolean) => void;
  setError: (err: string | null) => void;
}

export const useWeatherStore = create<WeatherState>((set) => ({
  targetLocation: {
    name: 'Brasília, Brazil',
    latitude: -15.7975,
    longitude: -47.8919,
  },
  selectedObservation: null,
  forecastData: null,
  temperatureUnit: '°C',
  speedUnit: 'km/h',
  isLoading: false,
  errorMessage: null,

  setTargetLocation: (targetLocation) => set({ targetLocation }),
  setSelectedObservation: (selectedObservation) => set({ selectedObservation }),
  setForecastData: (forecastData) => set({ forecastData }),
  setTemperatureUnit: (temperatureUnit) => set({ temperatureUnit }),
  setSpeedUnit: (speedUnit) => set({ speedUnit }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (errorMessage) => set({ errorMessage }),
}));
