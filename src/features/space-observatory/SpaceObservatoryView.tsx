/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Radio, RefreshCw, Satellite } from 'lucide-react';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { translations } from '@/core/config/i18n';
import { useOrbitalTelemetry } from './hooks/useOrbitalTelemetry';
import { OrbitalTelemetryCard } from './components/OrbitalTelemetryCard';

export const SpaceObservatoryView: React.FC = () => {
  const { language } = usePreferencesStore();
  const t = translations[language];
  const spaceLabels = t.modules.spaceObservatory;

  const {
    orbitalObjects,
    selectedObjectId,
    setSelectedObjectId,
    activeObject,
    isLoading,
    refreshTelemetry,
    handleFocusOrbitalPosition,
    handleFlyToSubSatellitePoint,
  } = useOrbitalTelemetry();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold font-space text-[#A78BFA] uppercase tracking-[0.12em] flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#A78BFA]" />
            {spaceLabels.title}
          </h3>
          <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">{spaceLabels.desc}</p>
        </div>
        <button
          onClick={refreshTelemetry}
          disabled={isLoading}
          aria-label="Refresh orbital telemetry"
          className="p-1.5 rounded-lg atlas-btn-secondary shrink-0"
          title="Refresh orbital telemetry"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Orbital Object Selector Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {orbitalObjects.map((obj) => (
          <button
            key={obj.id}
            onClick={() => setSelectedObjectId(obj.id)}
            aria-pressed={selectedObjectId === obj.id}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors duration-150 shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
              selectedObjectId === obj.id
                ? 'atlas-tab-active'
                : 'atlas-tab'
            }`}
          >
            <Satellite className="w-3.5 h-3.5 text-[#A78BFA]" />
            <span>{obj.name.split('(')[0].trim()}</span>
          </button>
        ))}
      </div>

      {/* Active Orbital Object Telemetry Card */}
      {activeObject && (
        <OrbitalTelemetryCard
          orbitalObject={activeObject}
          altitudeLabel={spaceLabels.altitudeKm}
          speedLabel={spaceLabels.orbitalSpeed}
          onFocusOrbital={handleFocusOrbitalPosition}
          onFocusSubSatellite={handleFlyToSubSatellitePoint}
        />
      )}

      {/* Orbit parameters summary */}
      <div className="p-3 atlas-card-inset text-[11px] text-[#94A3B8] space-y-1 font-mono tabular-nums">
        <p className="text-[#DCE6F2] font-semibold font-sans">Orbital Mechanics Reference:</p>
        <p>• True Orbital Position: 3D Cartesian coordinates (Alt: ~{activeObject ? activeObject.altitudeKm : 420} km)</p>
        <p>• Sub-Satellite Point: Nadir surface projection (WGS84 EPSG:4326)</p>
        <p>• Celestial Frame: Earth-Centered Inertial reference</p>
      </div>
    </div>
  );
};
