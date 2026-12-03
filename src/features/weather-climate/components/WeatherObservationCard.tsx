import React from 'react';
import { Wind, Droplets, Gauge, Cloud } from 'lucide-react';
import { WeatherData, WeatherObservation } from '@/types/weather';

interface WeatherObservationLabels {
  feelsLike: string;
  humidity: string;
  windSpeed: string;
  pressure: string;
  cloudCover: string;
  sevenDayForecast: string;
}

interface WeatherObservationCardProps {
  observation: WeatherObservation;
  forecastData: WeatherData | null;
  temperatureUnit: '°C' | '°F';
  onChangeUnit: (unit: '°C' | '°F') => void;
  convertTemp: (celsius: number) => number;
  labels: WeatherObservationLabels;
}

export const WeatherObservationCard: React.FC<WeatherObservationCardProps> = ({
  observation,
  forecastData,
  temperatureUnit,
  onChangeUnit,
  convertTemp,
  labels,
}) => {
  return (
    <div className="p-4 rounded-xl bg-[#152238]/85 border border-[#F5B942]/35 space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-sm font-bold font-space text-[#DCE6F2] truncate">{observation.locationName}</h4>
          <p className="text-xs text-[#F5B942] font-medium">{observation.weatherDescription}</p>
        </div>
        {/* Unit Switcher */}
        <div className="flex items-center bg-[#080F1E]/85 rounded-md p-0.5 border border-[#2A3C58] text-[10px] font-mono shrink-0">
          <button
            onClick={() => onChangeUnit('°C')}
            aria-pressed={temperatureUnit === '°C'}
            className={`px-2 py-0.5 rounded transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942]/60 ${
              temperatureUnit === '°C' ? 'bg-[#F5B942]/18 text-[#F5B942] font-bold' : 'text-[#94A3B8] hover:text-[#DCE6F2]'
            }`}
          >
            °C
          </button>
          <button
            onClick={() => onChangeUnit('°F')}
            aria-pressed={temperatureUnit === '°F'}
            className={`px-2 py-0.5 rounded transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942]/60 ${
              temperatureUnit === '°F' ? 'bg-[#F5B942]/18 text-[#F5B942] font-bold' : 'text-[#94A3B8] hover:text-[#DCE6F2]'
            }`}
          >
            °F
          </button>
        </div>
      </div>

      {/* Big Temperature Indicator */}
      <div className="flex items-baseline gap-2.5">
        <span className="text-4xl font-extrabold font-space text-[#DCE6F2] tabular-nums tracking-tight">
          {convertTemp(observation.temperature)}
          {temperatureUnit}
        </span>
        <span className="text-xs text-[#94A3B8] tabular-nums">
          {labels.feelsLike}: {convertTemp(observation.apparentTemperature)}
          {temperatureUnit}
        </span>
      </div>

      {/* Atmospheric Grid */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="p-2.5 rounded-lg bg-[#080F1E]/70 border border-[#2A3C58] flex items-center gap-2">
          <Droplets className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] text-[#64748B] uppercase font-mono block">{labels.humidity}</span>
            <p className="font-mono tabular-nums text-[#DCE6F2] font-semibold">{observation.relativeHumidity}%</p>
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-[#080F1E]/70 border border-[#2A3C58] flex items-center gap-2">
          <Wind className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] text-[#64748B] uppercase font-mono block">{labels.windSpeed}</span>
            <p className="font-mono tabular-nums text-[#DCE6F2] font-semibold">{observation.windSpeed} km/h</p>
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-[#080F1E]/70 border border-[#2A3C58] flex items-center gap-2">
          <Gauge className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] text-[#64748B] uppercase font-mono block">{labels.pressure}</span>
            <p className="font-mono tabular-nums text-[#DCE6F2] font-semibold">{observation.surfacePressure} hPa</p>
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-[#080F1E]/70 border border-[#2A3C58] flex items-center gap-2">
          <Cloud className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] text-[#64748B] uppercase font-mono block">{labels.cloudCover}</span>
            <p className="font-mono tabular-nums text-[#DCE6F2] font-semibold">{observation.cloudCover}%</p>
          </div>
        </div>
      </div>

      {/* 7-Day Forecast */}
      {forecastData && forecastData.forecast.length > 0 && (
        <div className="pt-2.5 border-t border-[#2A3C58] space-y-2">
          <span className="atlas-section-label block">
            {labels.sevenDayForecast}
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            {forecastData.forecast.slice(0, 4).map((f) => (
              <div
                key={f.date}
                className="p-2 rounded-lg bg-[#080F1E]/65 border border-[#2A3C58] text-center"
              >
                <span className="text-[10px] text-[#64748B] font-mono tabular-nums block">{f.date.slice(5)}</span>
                <span className="text-xs font-bold text-[#DCE6F2] tabular-nums block my-0.5">
                  {convertTemp(f.tempMax)}°
                </span>
                <span className="text-[10px] text-[#94A3B8] block font-mono tabular-nums">
                  {convertTemp(f.tempMin)}°
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="text-[10px] text-[#64748B] font-mono pt-1">
        Data: Open-Meteo.com (WMO Normalized)
      </div>
    </div>
  );
};
