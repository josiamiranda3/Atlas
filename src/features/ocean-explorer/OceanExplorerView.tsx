import React from 'react';
import { Waves, Navigation, Info } from 'lucide-react';
import { useLocationStore } from '@/stores/locationStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { VERIFIED_OCEAN_TRENCHES, VERIFIED_OCEAN_BASINS, OceanFeature } from '@/data-access/geography/oceanData';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { translations } from '@/core/config/i18n';

export const OceanExplorerView: React.FC = () => {
  const setSelectedLocation = useLocationStore((s) => s.setSelectedLocation);
  const language = usePreferencesStore((s) => s.language);
  const t = translations[language];

  const handleSelectOceanFeature = (feature: OceanFeature) => {
    setSelectedLocation(feature);
    CameraNavigationService.flyToExactLocation({
      id: feature.id,
      name: feature.name,
      latitude: feature.latitude,
      longitude: feature.longitude,
      altitude: feature.altitude || (feature.category === 'trench' ? 80000 : 250000),
      category: feature.category || 'ocean_trench',
      color: '#0B70A8',
    });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h3 className="text-xs font-bold font-space text-[#A78BFA] uppercase tracking-[0.12em] flex items-center gap-2">
          <Waves className="w-4 h-4 text-[#60A5FA]" />
          {t.modules.oceanExplorer.title}
        </h3>
        <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
          {t.modules.oceanExplorer.desc}
        </p>
      </div>

      {/* Abyssal Trenches Section */}
      <div className="space-y-2">
        <span className="atlas-section-label block">
          {t.modules.oceanExplorer.trenches}
        </span>

        <div className="space-y-1.5">
          {VERIFIED_OCEAN_TRENCHES.map((trench) => (
            <button
              key={trench.id}
              onClick={() => handleSelectOceanFeature(trench)}
              className="w-full p-2.5 rounded-xl atlas-btn-secondary font-normal text-left group flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <h4 className="text-xs font-semibold text-[#DCE6F2] group-hover:text-[#C4B5FD] transition-colors truncate">
                  {trench.name}
                </h4>
                <div className="flex items-center gap-2 text-[10px] text-[#94A3B8] font-mono tabular-nums mt-0.5">
                  <span className="text-[#60A5FA] font-bold">-{trench.maxDepthMeters.toLocaleString()} m</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{trench.oceanRegion}</span>
                </div>
              </div>
              <Navigation className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#A78BFA] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* Major Ocean Basins */}
      <div className="space-y-2">
        <span className="atlas-section-label block">
          {t.modules.oceanExplorer.oceanBasins}
        </span>

        <div className="grid grid-cols-2 gap-1.5">
          {VERIFIED_OCEAN_BASINS.map((basin) => (
            <button
              key={basin.id}
              onClick={() => handleSelectOceanFeature(basin)}
              className="p-2.5 rounded-xl atlas-btn-secondary font-normal text-left group"
            >
              <h4 className="text-xs font-semibold text-[#DCE6F2] group-hover:text-[#C4B5FD] truncate">
                {basin.name}
              </h4>
              <p className="text-[10px] text-[#94A3B8] font-mono tabular-nums mt-0.5">
                Avg: -{basin.averageDepthMeters?.toLocaleString()} m
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Bathymetry note */}
      <div className="p-3 atlas-card-inset text-[11px] text-[#94A3B8] space-y-1">
        <div className="flex items-center gap-1.5 text-[#DCE6F2] font-semibold">
          <Info className="w-3.5 h-3.5 text-[#60A5FA]" />
          <span>GEBCO Bathymetry Data Reference</span>
        </div>
        <p className="leading-relaxed">
          Depths derived from General Bathymetric Chart of the Oceans (GEBCO) sonar grids and NOAA satellite altimetry.
        </p>
      </div>
    </div>
  );
};
