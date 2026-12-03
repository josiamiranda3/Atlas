import React from 'react';
import { CloudSun } from 'lucide-react';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { translations } from '@/core/config/i18n';
import { useWeatherClimate } from './hooks/useWeatherClimate';
import { WeatherSearchBar } from './components/WeatherSearchBar';
import { WeatherObservationCard } from './components/WeatherObservationCard';

export const WeatherClimateView: React.FC = () => {
  const { language } = usePreferencesStore();
  const t = translations[language];
  const weatherLabels = t.modules.weatherClimate;

  const {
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
  } = useWeatherClimate();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h3 className="text-[11px] font-bold font-space text-[#F5B942] uppercase tracking-[0.12em] flex items-center gap-2">
          <CloudSun className="w-4 h-4 text-[#F5B942]" />
          {weatherLabels.title}
        </h3>
        <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
          {weatherLabels.clickMapInspect}
        </p>
      </div>

      {/* Location Search Bar */}
      <WeatherSearchBar
        searchVal={searchVal}
        onSearchChange={setSearchVal}
        placeholder={weatherLabels.searchLocation}
        isSearching={isSearching}
        searchResults={searchResults}
        onSelectItem={handleSelectWeatherItem}
      />

      {/* Current Observations Card */}
      {isLoading ? (
        <div className="p-8 atlas-card text-center text-xs text-[#94A3B8] font-mono">
          Querying Open-Meteo High-Resolution Atmospheric Model...
        </div>
      ) : selectedObservation ? (
        <WeatherObservationCard
          observation={selectedObservation}
          forecastData={forecastData}
          temperatureUnit={temperatureUnit}
          onChangeUnit={setTemperatureUnit}
          convertTemp={convertTemp}
          labels={{
            feelsLike: weatherLabels.feelsLike,
            humidity: weatherLabels.humidity,
            windSpeed: weatherLabels.windSpeed,
            pressure: weatherLabels.pressure,
            cloudCover: weatherLabels.cloudCover,
            sevenDayForecast: weatherLabels.sevenDayForecast,
          }}
        />
      ) : null}
    </div>
  );
};
