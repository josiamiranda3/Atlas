import React, { useState } from 'react';
import { Compass, Globe, Mountain, Droplets, MapPin, Navigation } from 'lucide-react';
import { useExplorerStore } from '@/stores/explorerStore';
import { useLocationStore } from '@/stores/locationStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { GLOBAL_COUNTRIES } from '@/data-access/geography/countryDataset';
import { countryRecordToGeoLocation } from '@/core/services/unifiedSearchService';
import { getCountryByCode } from '@/core/services/countryBoundsService';
import {
  VERIFIED_MOUNTAINS,
  VERIFIED_RIVERS,
  VERIFIED_DESERTS,
} from '@/data-access/geography/naturalEarthData';
import { GeoLocation } from '@/types/geospatial';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { translations } from '@/core/config/i18n';

export const GeographicDiscoveryView: React.FC = () => {
  const { setSelectedLocation, setSelectedCountry } = useLocationStore();
  const { language } = usePreferencesStore();
  const t = translations[language];

  const [activeTab, setActiveTab] = useState<'countries' | 'mountains' | 'rivers' | 'deserts'>('countries');

  const globalCountryLocations = GLOBAL_COUNTRIES.map(countryRecordToGeoLocation);

  const getList = (): GeoLocation[] => {
    switch (activeTab) {
      case 'countries':
        return globalCountryLocations;
      case 'mountains':
        return VERIFIED_MOUNTAINS;
      case 'rivers':
        return VERIFIED_RIVERS;
      case 'deserts':
        return VERIFIED_DESERTS;
      default:
        return globalCountryLocations;
    }
  };

  const handleSelectFeature = (feat: GeoLocation) => {
    if (feat.category === 'country') {
      const countryCode = feat.countryCode || feat.id.replace('country_', '');
      const countryRecord = getCountryByCode(countryCode);
      if (countryRecord) {
        setSelectedLocation(null);
        setSelectedCountry(countryRecord);
        useGeographicSelectionStore.getState().setSelectedCountry(countryRecord);
        CameraNavigationService.flyToCountry(countryRecord);
        return;
      }
    }

    setSelectedCountry(null);
    useGeographicSelectionStore.getState().setSelectedCountry(null);
    setSelectedLocation(feat);
    CameraNavigationService.flyToFeature(feat);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h3 className="text-[11px] font-bold font-space text-[#34D399] uppercase tracking-[0.12em] flex items-center gap-2">
          <Compass className="w-4 h-4 text-[#34D399]" />
          {t.modules.geographicDiscovery.title}
        </h3>
        <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
          {t.modules.geographicDiscovery.desc}
        </p>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-[#080F1E]/85 rounded-xl border border-[#2A3C58]">
        {[
          { id: 'countries', label: t.modules.geographicDiscovery.countries, icon: Globe },
          { id: 'mountains', label: t.modules.geographicDiscovery.mountains, icon: Mountain },
          { id: 'rivers', label: t.modules.geographicDiscovery.rivers, icon: Droplets },
          { id: 'deserts', label: t.modules.geographicDiscovery.deserts, icon: MapPin },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              aria-pressed={isActive}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]/60 ${
                isActive
                  ? 'bg-[#34D399]/18 text-[#34D399] border border-[#34D399]/45'
                  : 'text-[#94A3B8] hover:text-[#DCE6F2] border border-transparent'
              }`}
            >
              <Icon className="w-3 h-3 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Feature List */}
      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {getList().map((feat) => (
          <button
            key={feat.id}
            onClick={() => handleSelectFeature(feat)}
            className="w-full p-3 rounded-xl bg-[#1C2C46]/50 hover:bg-[#1C2C46]/85 border border-[#2A3C58] hover:border-[#34D399]/45 text-left transition-all group flex items-start justify-between gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]/60"
          >
            <div className="min-w-0">
              <h4 className="text-xs font-semibold text-[#DCE6F2] group-hover:text-[#34D399] transition-colors">
                {feat.displayName || feat.name}
              </h4>
              <p className="text-[11px] text-[#94A3B8] mt-1 line-clamp-2 leading-relaxed">
                {feat.description}
              </p>
              <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[10px] text-[#64748B] font-mono tabular-nums mt-2">
                {feat.continent && <span>{feat.continent}</span>}
                {feat.capital && <span>· Cap: {feat.capital}</span>}
                {feat.population && <span>· Pop: {feat.population.toLocaleString()}</span>}
              </div>
            </div>

            <Navigation className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#34D399] opacity-0 group-hover:opacity-100 transition-all shrink-0 mt-1" />
          </button>
        ))}
      </div>
    </div>
  );
};
