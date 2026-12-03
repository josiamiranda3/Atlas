import React from 'react';
import { Globe, Sun, Moon, Eye, Compass, Navigation, X } from 'lucide-react';
import { useExplorerStore } from '@/stores/explorerStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { ContinentNavigationService } from '@/core/services/continentNavigationService';
import { translations } from '@/core/config/i18n';

const CONTINENT_ITEMS = [
  { id: 'south_america', name: 'South America', namePt: 'América do Sul' },
  { id: 'north_america', name: 'North America', namePt: 'América do Norte' },
  { id: 'europe', name: 'Europe', namePt: 'Europa' },
  { id: 'asia', name: 'Asia', namePt: 'Ásia' },
  { id: 'africa', name: 'Africa', namePt: 'África' },
  { id: 'oceania', name: 'Oceania', namePt: 'Oceania' },
  { id: 'antarctica', name: 'Antarctica', namePt: 'Antártica' },
];

export const PlanetExplorerView: React.FC = () => {
  const isDayNightLightingEnabled = useExplorerStore((s) => s.isDayNightLightingEnabled);
  const toggleDayNightLighting = useExplorerStore((s) => s.toggleDayNightLighting);
  const isAtmosphereEnabled = useExplorerStore((s) => s.isAtmosphereEnabled);
  const toggleAtmosphere = useExplorerStore((s) => s.toggleAtmosphere);
  const resetGlobalView = useExplorerStore((s) => s.resetGlobalView);
  const language = usePreferencesStore((s) => s.language);
  const selectedContinent = useGeographicSelectionStore((s) => s.selectedContinent);
  const t = translations[language];

  return (
    <div className="space-y-4">
      {/* Header Description */}
      <div>
        <h3 className="text-xs font-bold font-space text-[#A78BFA] uppercase tracking-[0.12em] flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#A78BFA]" />
          {t.modules.planetExplorer.title}
        </h3>
        <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
          {t.modules.planetExplorer.desc}
        </p>
      </div>

      {/* Atmospheric & Lighting Controls */}
      <div className="space-y-2 p-3 atlas-card">
        <span className="atlas-section-label block">
          {t.modules.planetExplorer.lightingMode}
        </span>

        <button
          onClick={toggleDayNightLighting}
          aria-pressed={isDayNightLightingEnabled}
          className={`w-full py-2 px-3 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
            isDayNightLightingEnabled
              ? 'bg-[#F5B942]/14 border-[#F5B942]/50 text-[#F5B942]'
              : 'bg-[#080F1E]/65 border-[#2A3C58] text-[#DCE6F2] hover:border-[#A78BFA]/45'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            {isDayNightLightingEnabled ? <Sun className="w-3.5 h-3.5 text-[#F5B942] shrink-0" /> : <Moon className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />}
            <span className="truncate">{t.modules.planetExplorer.dayNightLighting}</span>
          </span>
          <span className="text-[10px] font-mono tabular-nums shrink-0">{isDayNightLightingEnabled ? '● ON' : '○ OFF'}</span>
        </button>

        <button
          onClick={toggleAtmosphere}
          aria-pressed={isAtmosphereEnabled}
          className={`w-full py-2 px-3 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
            isAtmosphereEnabled
              ? 'bg-[#A78BFA]/15 border-[#A78BFA]/55 text-[#C4B5FD]'
              : 'bg-[#080F1E]/65 border-[#2A3C58] text-[#DCE6F2] hover:border-[#A78BFA]/45'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Eye className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />
            <span className="truncate">{t.modules.planetExplorer.showAtmosphere}</span>
          </span>
          <span className="text-[10px] font-mono tabular-nums shrink-0">{isAtmosphereEnabled ? '● ON' : '○ OFF'}</span>
        </button>
      </div>

      {/* Continent Navigation Quick Jump */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between">
          <span className="atlas-section-label">
            {t.modules.planetExplorer.flyToContinent}
          </span>
          {selectedContinent && (
            <button
              onClick={() => ContinentNavigationService.clearContinentHighlight()}
              className="text-[10px] text-[#A78BFA] hover:text-[#C4B5FD] flex items-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 rounded px-1"
              title="Clear Highlight"
            >
              <X className="w-2.5 h-2.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {CONTINENT_ITEMS.map((c) => {
            const isSelected = selectedContinent?.id === c.id;
            const displayName = language === 'pt-BR' ? c.namePt : c.name;

            return (
              <button
                key={c.id}
                onClick={() => ContinentNavigationService.flyToContinent(c.id)}
                aria-pressed={isSelected}
                className={`py-2 px-2.5 rounded-lg border text-left text-xs transition-colors duration-150 flex items-center justify-between gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
                  isSelected
                    ? 'bg-[#A78BFA]/16 border-[#A78BFA]/65 text-[#C4B5FD] font-semibold'
                    : 'atlas-btn-secondary font-normal'
                }`}
              >
                <span className="truncate">{displayName}</span>
                <Navigation className={`w-3 h-3 shrink-0 ${isSelected ? 'text-[#C4B5FD]' : 'text-[#94A3B8]'}`} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Global View Reset */}
      <div className="pt-2 border-t border-[#2A3C58]/80">
        <button
          onClick={resetGlobalView}
          className="w-full py-2.5 px-4 rounded-xl atlas-btn-primary text-xs flex items-center justify-center gap-2"
        >
          <Compass className="w-4 h-4" />
          {t.modules.planetExplorer.resetCamera}
        </button>
      </div>
    </div>
  );
};
