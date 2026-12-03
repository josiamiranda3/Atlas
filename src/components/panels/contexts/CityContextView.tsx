import React from 'react';
import { Building2, CloudSun, Navigation } from 'lucide-react';
import { GeographicSearchResult } from '@/types/search';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { fetchWeatherForLocation } from '@/data-access/weather/openMeteoAdapter';
import { useExplorerStore } from '@/stores/explorerStore';
import { useJournalStore } from '@/stores/journalStore';
import { useWeatherStore } from '@/stores/weatherStore';
import { PanelShell } from '../components/PanelShell';
import { CoordinateRow } from '../components/CoordinateRow';
import { JournalBookmarkButton } from '../components/JournalBookmarkButton';

export interface CityContextViewProps {
  city: GeographicSearchResult;
  copied: boolean;
  bookmarked: boolean;
  onCopyCoords: (lat: number, lon: number) => void;
  onBookmarkFeedback: () => void;
  onClose: () => void;
}

export const CityContextView: React.FC<CityContextViewProps> = ({
  city,
  copied,
  bookmarked,
  onCopyCoords,
  onBookmarkFeedback,
  onClose,
}) => {
  const setActiveModule = useExplorerStore((s) => s.setActiveModule);
  const addBookmark = useJournalStore((s) => s.addBookmark);
  const setTargetLocation = useWeatherStore((s) => s.setTargetLocation);
  const setSelectedObservation = useWeatherStore((s) => s.setSelectedObservation);
  const setForecastData = useWeatherStore((s) => s.setForecastData);
  const setWeatherLoading = useWeatherStore((s) => s.setLoading);

  const handleInspectWeather = () => {
    setTargetLocation({
      name: city.name,
      latitude: city.latitude,
      longitude: city.longitude,
    });
    setWeatherLoading(true);
    setActiveModule('weather');
    fetchWeatherForLocation(city.latitude, city.longitude, city.name)
      .then((res) => {
        setSelectedObservation(res.current);
        setForecastData(res);
        setWeatherLoading(false);
      })
      .catch(() => setWeatherLoading(false));
  };

  const handleSaveCityToJournal = async () => {
    const camera = useExplorerStore.getState().camera;
    await addBookmark({
      title: city.displayName || city.name,
      notes: `Exploration entry in city ${city.name}, ${city.admin1 || ''} ${city.countryName || ''}. Lat: ${city.latitude}, Lon: ${city.longitude}`,
      tags: ['city', city.countryCode || 'global'],
      category: 'field-study',
      coordinates: {
        latitude: city.latitude,
        longitude: city.longitude,
        altitude: city.altitude,
      },
      cameraState: camera,
    });
    onBookmarkFeedback();
  };

  return (
    <PanelShell
      ariaLabel="City Details"
      accent="emerald"
      icon={<Building2 className="w-4 h-4 text-[#34D399]" />}
      title={`City · ${city.countryCode || 'Global'}`}
      onClose={onClose}
    >
      <div>
        <h4 className="text-base font-bold font-space text-[#DCE6F2]">{city.name}</h4>
        <p className="text-xs text-[#34D399] font-medium mt-0.5">
          {[city.admin1, city.countryName].filter(Boolean).join(', ')}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 text-center text-xs">
        {city.countryName && (
          <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58]">
            <span className="text-[10px] text-[#64748B] uppercase font-mono">Country</span>
            <p className="font-semibold text-[#DCE6F2] mt-0.5 truncate">{city.countryName}</p>
          </div>
        )}
        {city.admin1 && (
          <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58]">
            <span className="text-[10px] text-[#64748B] uppercase font-mono">Region</span>
            <p className="font-semibold text-[#34D399] mt-0.5 truncate">{city.admin1}</p>
          </div>
        )}
      </div>

      <CoordinateRow
        label="COORDINATES:"
        latitude={city.latitude}
        longitude={city.longitude}
        copied={copied}
        onCopy={onCopyCoords}
        hoverAccent="emerald"
      />

      <div className="flex items-center gap-2 pt-2.5 border-t border-[#2A3C58]">
        <button
          onClick={() => CameraNavigationService.flyToCity(city)}
          className="flex-1 py-2 rounded-lg bg-[#34D399]/18 hover:bg-[#34D399]/28 border border-[#34D399]/55 text-xs font-semibold text-[#34D399] flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]/60"
        >
          <Navigation className="w-3.5 h-3.5" />
          Fly To City
        </button>

        <button
          onClick={handleInspectWeather}
          className="py-2 px-3 rounded-lg bg-[#F5B942]/15 hover:bg-[#F5B942]/25 border border-[#F5B942]/45 text-xs font-semibold text-[#F5B942] flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942]/60"
          title="Inspect Weather"
        >
          <CloudSun className="w-3.5 h-3.5" />
          Weather
        </button>

        <JournalBookmarkButton bookmarked={bookmarked} onClick={handleSaveCityToJournal} />
      </div>
    </PanelShell>
  );
};
