import { useEffect, useRef, useState } from 'react';
import { useWeatherStore } from '@/stores/weatherStore';
import { useLocationStore } from '@/stores/locationStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { fetchWeatherForLocation } from '@/data-access/weather/openMeteoAdapter';
import { searchCountries, searchCities } from '@/core/services/unifiedSearchService';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { WeatherSearchItem } from '../types/weatherClimate.types';
import {
  buildWeatherSearchItems,
  convertTemperature,
  formatWeatherLocationLabel,
} from '../utils/weatherUtils';

export function useWeatherClimate() {
  const {
    targetLocation,
    setTargetLocation,
    selectedObservation,
    setSelectedObservation,
    forecastData,
    setForecastData,
    temperatureUnit,
    setTemperatureUnit,
    isLoading,
    setLoading,
  } = useWeatherStore();
  const { setSelectedCountry } = useLocationStore();

  const [searchVal, setSearchVal] = useState('');
  const [searchResults, setSearchResults] = useState<WeatherSearchItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const weatherReqIdRef = useRef(0);

  // Fetch initial weather if target exists and observation is not loaded yet
  useEffect(() => {
    if (!targetLocation || selectedObservation) return;
    let active = true;
    setLoading(true);
    fetchWeatherForLocation(targetLocation.latitude, targetLocation.longitude, targetLocation.name)
      .then((res) => {
        if (!active) return;
        setSelectedObservation(res.current);
        setForecastData(res);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [targetLocation, selectedObservation, setForecastData, setLoading, setSelectedObservation]);

  // Debounced weather search separating countries and cities
  useEffect(() => {
    if (!searchVal.trim() || searchVal.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearching(true);
      const countryMatches = searchCountries(searchVal);

      let cities = [] as Awaited<ReturnType<typeof searchCities>>;
      if (searchVal.trim().length >= 3) {
        try {
          cities = await searchCities(searchVal, { count: 6 });
        } catch {
          cities = [];
        }
      }

      if (!cancelled) {
        setSearchResults(buildWeatherSearchItems(countryMatches, cities, 8));
        setIsSearching(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchVal]);

  const handleSelectWeatherItem = async (item: WeatherSearchItem) => {
    const reqId = ++weatherReqIdRef.current;
    const isCountry = item.type === 'country';
    const label = formatWeatherLocationLabel(item);

    setTargetLocation({ name: label, latitude: item.latitude, longitude: item.longitude });
    setSearchResults([]);
    setSearchVal('');
    setLoading(true);

    if (isCountry && item.countryRecord) {
      setSelectedCountry(item.countryRecord);
      useGeographicSelectionStore.getState().setSelectedCountry(item.countryRecord);
      CameraNavigationService.flyToCountry(item.countryRecord);
    } else {
      setSelectedCountry(null);
      useGeographicSelectionStore.getState().setSelectedCountry(null);
      CameraNavigationService.flyToExactLocation({
        id: item.id,
        name: item.displayName,
        latitude: item.latitude,
        longitude: item.longitude,
        category: 'weather',
        color: '#38BDF8',
      });
    }

    try {
      const res = await fetchWeatherForLocation(item.latitude, item.longitude, label, item.name);
      if (reqId !== weatherReqIdRef.current) return;
      setSelectedObservation(res.current);
      setForecastData(res);
    } catch (err) {
      if (reqId === weatherReqIdRef.current) {
        console.error(err);
      }
    } finally {
      if (reqId === weatherReqIdRef.current) {
        setLoading(false);
      }
    }
  };

  const convertTemp = (celsius: number) => convertTemperature(celsius, temperatureUnit);

  return {
    selectedObservation,
    forecastData,
    temperatureUnit,
    setTemperatureUnit,
    isLoading,
    searchVal,
    setSearchVal,
    searchResults,
    isSearching,
    handleSelectWeatherItem,
    convertTemp,
  };
}
