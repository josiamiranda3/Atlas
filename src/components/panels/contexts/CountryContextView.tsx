import React from 'react';
import { Globe, Navigation } from 'lucide-react';
import { CountryRecord } from '@/types/geospatial';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { useExplorerStore } from '@/stores/explorerStore';
import { useJournalStore } from '@/stores/journalStore';
import { PanelShell } from '../components/PanelShell';
import { BoundingExtentBox } from '../components/BoundingExtentBox';
import { CoordinateRow } from '../components/CoordinateRow';
import { JournalBookmarkButton } from '../components/JournalBookmarkButton';

export interface CountryContextViewProps {
  country: CountryRecord;
  copied: boolean;
  bookmarked: boolean;
  onCopyCoords: (lat: number, lon: number) => void;
  onBookmarkFeedback: () => void;
  onClose: () => void;
}

export const CountryContextView: React.FC<CountryContextViewProps> = ({
  country,
  copied,
  bookmarked,
  onCopyCoords,
  onBookmarkFeedback,
  onClose,
}) => {
  const addBookmark = useJournalStore((s) => s.addBookmark);

  const handleSaveCountryToJournal = async () => {
    const camera = useExplorerStore.getState().camera;
    await addBookmark({
      title: `${country.name} (${country.iso2})`,
      notes: `Territory of ${country.name}. Capital: ${country.capital}. Population: ${country.population.toLocaleString()}. Area: ${country.areaKm2.toLocaleString()} km². ${country.description}`,
      tags: ['country', country.iso2, country.continent],
      category: 'field-study',
      coordinates: country.centroid,
      cameraState: camera,
    });
    onBookmarkFeedback();
  };

  return (
    <PanelShell
      ariaLabel="Country Territorial Details"
      accent="cyan"
      icon={<Globe className="w-4 h-4 text-[#A78BFA]" />}
      title={`Country · ${country.iso2} / ${country.iso3}`}
      onClose={onClose}
    >
      <div>
        <h4 className="text-base font-bold font-space text-[#DCE6F2]">{country.name}</h4>
        <p className="text-xs text-[#C4B5FD] font-medium mt-0.5">
          {country.namePt} · {country.officialName}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 text-center text-xs">
        <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58]">
          <span className="text-[10px] text-[#64748B] uppercase font-mono">Capital</span>
          <p className="font-semibold text-[#DCE6F2] mt-0.5 truncate">{country.capital}</p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58]">
          <span className="text-[10px] text-[#64748B] uppercase font-mono">Population</span>
          <p className="font-semibold text-[#F5B942] mt-0.5 font-mono tabular-nums">
            {country.population.toLocaleString()}
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58]">
          <span className="text-[10px] text-[#64748B] uppercase font-mono">Area</span>
          <p className="font-semibold text-[#DCE6F2] mt-0.5 font-mono tabular-nums">
            {country.areaKm2.toLocaleString()} km²
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58]">
          <span className="text-[10px] text-[#64748B] uppercase font-mono">Continent</span>
          <p className="font-semibold text-[#DCE6F2] mt-0.5">{country.continent}</p>
        </div>
      </div>

      <p className="text-xs text-[#94A3B8] leading-relaxed bg-[#080F1E]/75 p-3 rounded-xl border border-[#2A3C58]">
        {country.description}
      </p>

      <BoundingExtentBox
        title="Territorial Bounding Extent:"
        bounds={country.bounds}
        accent="cyan"
      />

      <CoordinateRow
        label="CENTROID:"
        latitude={country.centroid.latitude}
        longitude={country.centroid.longitude}
        copied={copied}
        onCopy={onCopyCoords}
        hoverAccent="cyan"
      />

      <div className="flex items-center gap-2 pt-2.5 border-t border-[#2A3C58]">
        <button
          onClick={() => CameraNavigationService.flyToCountry(country)}
          className="flex-1 py-2 rounded-lg atlas-btn-primary text-xs flex items-center justify-center gap-1.5"
        >
          <Navigation className="w-3.5 h-3.5" />
          Fit Country Bounds
        </button>

        <JournalBookmarkButton bookmarked={bookmarked} onClick={handleSaveCountryToJournal} />
      </div>
    </PanelShell>
  );
};
