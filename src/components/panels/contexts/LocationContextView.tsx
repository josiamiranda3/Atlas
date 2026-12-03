import React from 'react';
import { MapPin, Navigation } from 'lucide-react';
import { GeoLocation } from '@/types/geospatial';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { PanelShell } from '../components/PanelShell';
import { CoordinateRow } from '../components/CoordinateRow';

export interface LocationContextViewProps {
  location: GeoLocation;
  copied: boolean;
  onCopyCoords: (lat: number, lon: number) => void;
  onClose: () => void;
}

export const LocationContextView: React.FC<LocationContextViewProps> = ({
  location,
  copied,
  onCopyCoords,
  onClose,
}) => {
  return (
    <PanelShell
      ariaLabel="Geographic Location Details"
      accent="cyan"
      icon={<MapPin className="w-4 h-4 text-[#A78BFA]" />}
      title={location.category}
      onClose={onClose}
    >
      <div>
        <h4 className="text-base font-bold font-space text-[#DCE6F2]">{location.name}</h4>
        {location.countryName && (
          <p className="text-xs text-[#C4B5FD] font-medium mt-0.5">{location.countryName}</p>
        )}
      </div>

      <CoordinateRow
        label="POSITION:"
        latitude={location.latitude}
        longitude={location.longitude}
        copied={copied}
        onCopy={onCopyCoords}
        hoverAccent="cyan"
      />

      <div className="flex items-center gap-2 pt-2.5 border-t border-[#2A3C58]">
        <button
          onClick={() => {
            CameraNavigationService.flyToFeature(location);
          }}
          className="flex-1 py-2 rounded-lg atlas-btn-primary text-xs flex items-center justify-center gap-1.5"
        >
          <Navigation className="w-3.5 h-3.5" />
          Fly To
        </button>
      </div>
    </PanelShell>
  );
};
