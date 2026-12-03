import React from 'react';
import { Landmark, Navigation } from 'lucide-react';
import { AdministrativeRegion } from '@/data-access/geography/administrativeDataset';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { useExplorerStore } from '@/stores/explorerStore';
import { useJournalStore } from '@/stores/journalStore';
import { useMarkerStore } from '@/stores/useMarkerStore';
import { PanelShell } from '../components/PanelShell';
import { BoundingExtentBox } from '../components/BoundingExtentBox';
import { CoordinateRow } from '../components/CoordinateRow';
import { JournalBookmarkButton } from '../components/JournalBookmarkButton';

export interface RegionContextViewProps {
  region: AdministrativeRegion;
  copied: boolean;
  bookmarked: boolean;
  onCopyCoords: (lat: number, lon: number) => void;
  onBookmarkFeedback: () => void;
  onClose: () => void;
}

export const RegionContextView: React.FC<RegionContextViewProps> = ({
  region,
  copied,
  bookmarked,
  onCopyCoords,
  onBookmarkFeedback,
  onClose,
}) => {
  const addBookmark = useJournalStore((s) => s.addBookmark);
  const addMarker = useMarkerStore((s) => s.addMarker);

  const handleSaveRegionToJournal = async () => {
    const camera = useExplorerStore.getState().camera;
    await addBookmark({
      title: `${region.name}, ${region.countryName}`,
      notes: `${region.type.toUpperCase()} ${region.code}. Capital: ${region.capital}. Population: ${region.population.toLocaleString()}. Area: ${region.areaKm2.toLocaleString()} km². ${region.description}`,
      tags: ['administrative-region', region.countryCode, region.type],
      category: 'field-study',
      coordinates: region.centroid,
      cameraState: camera,
    });
    addMarker({
      id: `saved_reg_${region.id}`,
      label: `${region.name} (${region.code})`,
      category: 'saved_location',
      latitude: region.centroid.latitude,
      longitude: region.centroid.longitude,
      color: '#56D6A0',
      visible: true,
    });
    onBookmarkFeedback();
  };

  return (
    <PanelShell
      ariaLabel="Administrative Region Details"
      accent="purple"
      icon={<Landmark className="w-4 h-4 text-[#A78BFA]" />}
      title={`${region.type} · ${region.code}`}
      onClose={onClose}
    >
      <div>
        <h4 className="text-base font-bold font-space text-[#DCE6F2]">{region.name}</h4>
        <p className="text-xs text-[#C4B5FD] font-medium mt-0.5">
          {region.countryName} [{region.countryCode}]
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 text-center text-xs">
        <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58]">
          <span className="text-[10px] text-[#64748B] uppercase font-mono">Capital</span>
          <p className="font-semibold text-[#DCE6F2] mt-0.5 truncate">{region.capital}</p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58]">
          <span className="text-[10px] text-[#64748B] uppercase font-mono">Population</span>
          <p className="font-semibold text-[#F5B942] mt-0.5 font-mono tabular-nums">
            {region.population.toLocaleString()}
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58]">
          <span className="text-[10px] text-[#64748B] uppercase font-mono">Area</span>
          <p className="font-semibold text-[#DCE6F2] mt-0.5 font-mono tabular-nums">
            {region.areaKm2.toLocaleString()} km²
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58]">
          <span className="text-[10px] text-[#64748B] uppercase font-mono">ISO 3166-2</span>
          <p className="font-semibold text-[#34D399] mt-0.5 font-mono">{region.code}</p>
        </div>
      </div>

      <p className="text-xs text-[#94A3B8] leading-relaxed bg-[#080F1E]/75 p-3 rounded-xl border border-[#2A3C58]">
        {region.description}
      </p>

      <BoundingExtentBox
        title="Territorial Bounding Extent:"
        bounds={region.bounds}
        accent="purple"
      />

      <CoordinateRow
        label="CENTROID:"
        latitude={region.centroid.latitude}
        longitude={region.centroid.longitude}
        copied={copied}
        onCopy={onCopyCoords}
        hoverAccent="purple"
      />

      <div className="flex items-center gap-2 pt-2.5 border-t border-[#2A3C58]">
        <button
          onClick={() => CameraNavigationService.flyToRegion(region)}
          className="flex-1 py-2 rounded-lg atlas-btn-primary text-xs flex items-center justify-center gap-1.5"
        >
          <Navigation className="w-3.5 h-3.5" />
          Fit Territory
        </button>

        <JournalBookmarkButton bookmarked={bookmarked} onClick={handleSaveRegionToJournal} />
      </div>
    </PanelShell>
  );
};
