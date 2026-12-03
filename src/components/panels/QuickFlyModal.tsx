import React from 'react';
import { X, Navigation2, Compass } from 'lucide-react';
import { useLocationStore } from '@/stores/locationStore';
import { useExplorerStore } from '@/stores/explorerStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { translations } from '@/core/config/i18n';

interface DestinationPreset {
  name: string;
  category: string;
  latitude: number;
  longitude: number;
  altitude: number;
  heading?: number;
  pitch?: number;
}

const DESTINATIONS: DestinationPreset[] = [
  // Continents
  { name: 'South America', category: 'Continent', latitude: -15.0, longitude: -60.0, altitude: 7000000 },
  { name: 'North America', category: 'Continent', latitude: 40.0, longitude: -100.0, altitude: 8000000 },
  { name: 'Europe', category: 'Continent', latitude: 50.0, longitude: 15.0, altitude: 5000000 },
  { name: 'Asia', category: 'Continent', latitude: 35.0, longitude: 95.0, altitude: 9000000 },
  { name: 'Africa', category: 'Continent', latitude: 0.0, longitude: 20.0, altitude: 8000000 },
  { name: 'Oceania & Australia', category: 'Continent', latitude: -25.0, longitude: 135.0, altitude: 6000000 },
  { name: 'Antarctica', category: 'Continent', latitude: -82.0, longitude: 0.0, altitude: 7000000 },

  // Wonders & Major Features
  { name: 'Amazon Basin (Brazil)', category: 'Natural Wonder', latitude: -3.119, longitude: -60.021, altitude: 350000 },
  { name: 'Mount Everest (Himalayas)', category: 'Peak', latitude: 27.988, longitude: 86.925, altitude: 35000, pitch: -35 },
  { name: 'Mariana Trench (Challenger Deep)', category: 'Abyssal Trench', latitude: 11.373, longitude: 142.591, altitude: 150000 },
  { name: 'Sahara Desert (North Africa)', category: 'Desert', latitude: 23.416, longitude: 25.662, altitude: 2500000 },
  { name: 'Iceland Volcanic Plate', category: 'Geology', latitude: 64.963, longitude: -19.02, altitude: 800000 },
  { name: 'Tokyo (Japan)', category: 'Megacity', latitude: 35.676, longitude: 139.65, altitude: 45000 },
  { name: 'Paris (France)', category: 'Capital', latitude: 48.856, longitude: 2.352, altitude: 35000 },
  { name: 'Brasília (Brazil)', category: 'Capital', latitude: -15.797, longitude: -47.891, altitude: 40000 },
];

import { getCountryByCode } from '@/core/services/countryBoundsService';
import { ContinentNavigationService } from '@/core/services/continentNavigationService';

interface DestinationPresetWithContinent extends DestinationPreset {
  continentId?: string;
}

const CONTINENT_ID_MAP: Record<string, string> = {
  'South America': 'south_america',
  'North America': 'north_america',
  Europe: 'europe',
  Asia: 'asia',
  Africa: 'africa',
  'Oceania & Australia': 'oceania',
  Antarctica: 'antarctica',
};

export const QuickFlyModal: React.FC = () => {
  const isQuickFlyOpen = useLocationStore((s) => s.isQuickFlyOpen);
  const setIsQuickFlyOpen = useLocationStore((s) => s.setIsQuickFlyOpen);
  const setSelectedCountry = useLocationStore((s) => s.setSelectedCountry);
  const flyTo = useExplorerStore((s) => s.flyTo);
  const flyToBounds = useExplorerStore((s) => s.flyToBounds);
  const language = usePreferencesStore((s) => s.language);
  const t = translations[language];

  if (!isQuickFlyOpen) return null;

  const handleFly = (dest: DestinationPresetWithContinent) => {
    const continentId = dest.continentId ?? CONTINENT_ID_MAP[dest.name];
    if (continentId) {
      setSelectedCountry(null);
      ContinentNavigationService.flyToContinent(continentId);
      setIsQuickFlyOpen(false);
      return;
    }

    const country = getCountryByCode(dest.name);
    if (country) {
      setSelectedCountry(country);
      flyToBounds(country.bounds, { pitch: -85, duration: 2.2 });
    } else {
      flyTo(dest.latitude, dest.longitude, dest.altitude, dest.heading || 0, dest.pitch || -60, 2.5);
    }
    setIsQuickFlyOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick Fly Navigation"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#080F1E]/78 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-xl bg-[#101B2D] border border-[#2A3C58] shadow-2xl shadow-black/65 overflow-hidden flex flex-col">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#A78BFA]/55 to-transparent shrink-0" />
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#152238]/85 border-b border-[#2A3C58]">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-[#A78BFA]/12 border border-[#A78BFA]/35 flex items-center justify-center shrink-0">
              <Navigation2 className="w-3.5 h-3.5 text-[#A78BFA]" />
            </div>
            <h3 className="text-xs font-bold font-space text-[#DCE6F2] uppercase tracking-[0.14em]">
              {t.navigation.quickFly}
            </h3>
          </div>
          <button
            onClick={() => setIsQuickFlyOpen(false)}
            aria-label="Close quick fly"
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#DCE6F2] hover:bg-[#1C2C46] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content list */}
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[70vh] overflow-y-auto">
          {DESTINATIONS.map((dest) => (
            <button
              key={dest.name}
              onClick={() => handleFly(dest)}
              className="p-3 rounded-xl bg-[#1C2C46]/55 hover:bg-[#1C2C46] border border-[#2A3C58] hover:border-[#A78BFA]/45 text-left transition-all group flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-[#DCE6F2] group-hover:text-[#C4B5FD] transition-colors">
                  {dest.name}
                </span>
                <Compass className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#A78BFA] transition-colors shrink-0" />
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-[#64748B]">
                <span>{dest.category}</span>
                <span className="font-mono tabular-nums text-[#94A3B8]">
                  {dest.latitude.toFixed(1)}°, {dest.longitude.toFixed(1)}°
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
