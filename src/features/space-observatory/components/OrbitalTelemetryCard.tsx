import React from 'react';
import { Satellite, Globe, Eye } from 'lucide-react';
import { OrbitalObject } from '@/data-access/space/issAdapter';

interface OrbitalTelemetryCardProps {
  orbitalObject: OrbitalObject;
  altitudeLabel: string;
  speedLabel: string;
  onFocusOrbital: () => void;
  onFocusSubSatellite: () => void;
}

export const OrbitalTelemetryCard: React.FC<OrbitalTelemetryCardProps> = ({
  orbitalObject,
  altitudeLabel,
  speedLabel,
  onFocusOrbital,
  onFocusSubSatellite,
}) => {
  return (
    <div className="p-4 rounded-xl bg-[#1C2C46]/75 border border-[#A78BFA]/35 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Satellite className="w-4 h-4 text-[#A78BFA] shrink-0" />
          <h4 className="text-xs font-bold font-space text-[#DCE6F2] truncate">{orbitalObject.name}</h4>
        </div>
        <span className="text-[10px] font-mono tabular-nums text-[#F5B942] shrink-0 whitespace-nowrap">
          NORAD #{orbitalObject.noradId}
        </span>
      </div>

      {/* Real-time stats grid */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="p-2.5 atlas-card-inset">
          <span className="text-[10px] text-[#94A3B8] font-mono uppercase block">{altitudeLabel}</span>
          <p className="text-base font-bold text-[#C4B5FD] font-mono tabular-nums mt-0.5">
            {orbitalObject.altitudeKm} km
          </p>
        </div>

        <div className="p-2.5 atlas-card-inset">
          <span className="text-[10px] text-[#94A3B8] font-mono uppercase block">{speedLabel}</span>
          <p className="text-base font-bold text-[#DCE6F2] font-mono tabular-nums mt-0.5">
            {orbitalObject.velocityKmh.toLocaleString()} km/h
          </p>
        </div>
      </div>

      {/* Spatial coordinates breakdown */}
      <div className="p-3 atlas-card-inset text-xs font-mono tabular-nums space-y-1.5">
        <div className="flex justify-between items-center text-[#C4B5FD] font-semibold text-[10px] uppercase border-b border-[#2A3C58] pb-1.5">
          <span>3D ORBITAL ALTITUDE:</span>
          <span>{(orbitalObject.altitudeKm * 1000).toLocaleString()} m</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#94A3B8]">SUB-SATELLITE LAT:</span>
          <span className="text-[#DCE6F2]">{orbitalObject.latitude.toFixed(4)}°</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#94A3B8]">SUB-SATELLITE LON:</span>
          <span className="text-[#DCE6F2]">{orbitalObject.longitude.toFixed(4)}°</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#94A3B8]">ILLUMINATION:</span>
          <span
            className={
              orbitalObject.visibility === 'daylight'
                ? 'text-[#F5B942] font-semibold'
                : 'text-[#C4B5FD] font-semibold'
            }
          >
            {orbitalObject.visibility.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Dual Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
        <button
          onClick={onFocusOrbital}
          className="w-full py-2 px-3 rounded-lg atlas-btn-primary text-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
          title="Focus camera directly on the 3D satellite in space (with Earth in background)"
        >
          <Eye className="w-3.5 h-3.5" />
          Focus 3D Orbit
        </button>

        <button
          onClick={onFocusSubSatellite}
          className="w-full py-2 px-3 rounded-lg atlas-btn-secondary text-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
          title="View ground projection directly below satellite on Earth's surface"
        >
          <Globe className="w-3.5 h-3.5 text-[#94A3B8]" />
          Sub-Satellite Pt
        </button>
      </div>
    </div>
  );
};
