import React from 'react';
import { Globe, Navigation, X } from 'lucide-react';
import { ContinentGeometry } from '@/data-access/geography/continentDataset';
import { ContinentNavigationService } from '@/core/services/continentNavigationService';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { PanelShell } from '../components/PanelShell';
import { BoundingExtentBox } from '../components/BoundingExtentBox';

export interface ContinentContextViewProps {
  continent: ContinentGeometry;
  onClose: () => void;
}

export const ContinentContextView: React.FC<ContinentContextViewProps> = ({
  continent,
  onClose,
}) => {
  const { language } = usePreferencesStore();

  const handleRecenter = () => {
    ContinentNavigationService.flyToContinent(continent.id);
  };

  const handleClearContinent = () => {
    ContinentNavigationService.clearContinentHighlight();
    onClose();
  };

  return (
    <PanelShell
      ariaLabel="Continent Details"
      accent="cyan"
      icon={<Globe className="w-4 h-4 text-[#A78BFA]" />}
      title={language === 'pt-BR' ? 'Continente Global' : 'Global Continent'}
      onClose={onClose}
      bodyClassName="p-4 space-y-3"
    >
      <div>
        <h2 className="text-lg font-bold font-space text-[#DCE6F2]">
          {language === 'pt-BR' ? continent.localizedName : continent.name}
        </h2>
        <div className="text-xs text-[#C4B5FD] font-mono">
          {continent.name}{' '}
          {continent.localizedName !== continent.name ? `· ${continent.localizedName}` : ''}
        </div>
        <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">{continent.description}</p>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58]">
          <span className="text-[10px] text-[#64748B] uppercase font-mono block">Surface Area</span>
          <span className="text-[#DCE6F2] font-bold font-mono tabular-nums">
            {continent.areaKm2.toLocaleString()} km²
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58]">
          <span className="text-[10px] text-[#64748B] uppercase font-mono block">
            Data Provenance
          </span>
          <span className="text-[#34D399] font-bold">
            {continent.sourceVersion || 'Natural Earth'}
          </span>
        </div>
      </div>

      <BoundingExtentBox
        title="Geographic Bounding Extent:"
        bounds={continent.bounds}
        accent="cyan"
      />

      {continent.majorIslands && continent.majorIslands.length > 0 && (
        <div className="p-2.5 rounded-xl bg-[#080F1E]/75 border border-[#2A3C58] text-xs">
          <span className="text-[10px] text-[#64748B] uppercase font-mono block mb-1">
            Framed Islands &amp; Dependencies
          </span>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#DCE6F2]/90 leading-relaxed">
            {continent.majorIslands.map((island, idx) => (
              <React.Fragment key={island}>
                <span>{island}</span>
                {idx < continent.majorIslands!.length - 1 && (
                  <span aria-hidden="true" className="text-[#64748B]">·</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 pt-2.5 border-t border-[#2A3C58]">
        <button
          onClick={handleRecenter}
          className="flex-1 py-2 rounded-lg atlas-btn-primary text-xs flex items-center justify-center gap-1.5"
        >
          <Navigation className="w-3.5 h-3.5" />
          Frame Continent
        </button>
        <button
          onClick={handleClearContinent}
          className="py-2 px-3 rounded-lg atlas-btn-secondary text-xs flex items-center justify-center gap-1"
        >
          <X className="w-3.5 h-3.5" />
          Clear
        </button>
      </div>
    </PanelShell>
  );
};
