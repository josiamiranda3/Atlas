import React from 'react';
import { Compass, Navigation } from 'lucide-react';
import { MarkerItem } from '@/stores/useMarkerStore';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { PanelShell } from '../components/PanelShell';
import { CoordinateRow } from '../components/CoordinateRow';

export interface MarkerContextViewProps {
  marker: MarkerItem;
  onClose: () => void;
}

export const MarkerContextView: React.FC<MarkerContextViewProps> = ({ marker, onClose }) => {
  return (
    <PanelShell
      ariaLabel="Location Marker Details"
      accent="cyan"
      icon={<Compass className="w-4 h-4 text-[#A78BFA]" />}
      title={marker.category.replace('_', ' ')}
      onClose={onClose}
    >
      <div>
        <h4 className="text-base font-bold font-space text-[#DCE6F2]">{marker.label}</h4>
        <p className="text-xs text-[#94A3B8] mt-1 font-mono tabular-nums">
          Created: {new Date(marker.createdAt).toLocaleDateString()}
        </p>
      </div>

      <CoordinateRow
        label="POSITION:"
        latitude={marker.latitude}
        longitude={marker.longitude}
        displayMode="fixed4"
      />

      <div className="flex items-center gap-2 pt-2.5 border-t border-[#2A3C58]">
        <button
          onClick={() =>
            CameraNavigationService.flyToExactLocation({
              id: marker.id,
              name: marker.label,
              latitude: marker.latitude,
              longitude: marker.longitude,
              altitude: marker.altitude,
              category: marker.category,
              color: marker.color,
            })
          }
          className="flex-1 py-2 rounded-lg atlas-btn-primary text-xs flex items-center justify-center gap-1.5"
        >
          <Navigation className="w-3.5 h-3.5" />
          Focus Marker
        </button>
      </div>
    </PanelShell>
  );
};
