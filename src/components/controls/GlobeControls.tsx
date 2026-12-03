import React from 'react';
import { Plus, Minus, Sun, Moon, Maximize2, Minimize2, Eye, Compass, Crosshair } from 'lucide-react';
import { useExplorerStore, ProjectionType } from '@/stores/explorerStore';
import { useLayersStore } from '@/stores/layersStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { translations } from '@/core/config/i18n';
import {
  computeActiveScaleConstraint,
  computeSlantRangeForAltitude,
} from '@/geo-engine/imagery/imageryResolutionPolicy';

export const GlobeControls: React.FC = () => {
  const flyTo = useExplorerStore((s) => s.flyTo);
  const isDayNightLightingEnabled = useExplorerStore((s) => s.isDayNightLightingEnabled);
  const toggleDayNightLighting = useExplorerStore((s) => s.toggleDayNightLighting);
  const isAtmosphereEnabled = useExplorerStore((s) => s.isAtmosphereEnabled);
  const toggleAtmosphere = useExplorerStore((s) => s.toggleAtmosphere);
  const projection = useExplorerStore((s) => s.projection);
  const setProjection = useExplorerStore((s) => s.setProjection);
  const isFullscreen = useExplorerStore((s) => s.isFullscreen);
  const toggleFullscreen = useExplorerStore((s) => s.toggleFullscreen);
  const resetGlobalView = useExplorerStore((s) => s.resetGlobalView);
  const viewOrientationMode = useExplorerStore((s) => s.viewOrientationMode);
  const toggleViewOrientationMode = useExplorerStore((s) => s.toggleViewOrientationMode);
  const layers = useLayersStore((s) => s.layers);
  const language = usePreferencesStore((s) => s.language);
  const t = translations[language];

  const scaleConstraint = computeActiveScaleConstraint(layers);
  const minAltitudeFloor = scaleConstraint.hasRestriction
    ? scaleConstraint.minSafeAltitudeMeters
    : 500;
  const isAtMinScaleLimit = useExplorerStore(
    (s) => scaleConstraint.hasRestriction && s.camera.altitude <= minAltitudeFloor * 1.02
  );

  const handleZoomIn = () => {
    if (isAtMinScaleLimit) return;
    const camera = useExplorerStore.getState().camera;
    const targetAlt = Math.max(minAltitudeFloor, Math.round(camera.altitude * 0.5));
    const targetRange =
      scaleConstraint.hasRestriction && targetAlt === minAltitudeFloor
        ? computeSlantRangeForAltitude(targetAlt, camera.pitch)
        : targetAlt;
    flyTo(camera.latitude, camera.longitude, targetRange, camera.heading, camera.pitch, 0.8);
  };

  const handleZoomOut = () => {
    const camera = useExplorerStore.getState().camera;
    const targetAlt = Math.min(30000000, camera.altitude * 2.0);
    flyTo(camera.latitude, camera.longitude, targetAlt, camera.heading, camera.pitch, 0.8);
  };

  const handleToggleOrientation = () => {
    const camera = useExplorerStore.getState().camera;
    toggleViewOrientationMode();
    const newMode = viewOrientationMode === 'precision' ? 'perspective' : 'precision';
    const newPitch = newMode === 'precision' ? -90 : -60;

    const activeMarker = useGeographicSelectionStore.getState().selectedLocationMarker;
    const focalCenter = useGeographicSelectionStore.getState().cameraCenter;

    if (activeMarker) {
      flyTo(activeMarker.latitude, activeMarker.longitude, camera.altitude, camera.heading, newPitch, 1.2);
    } else if (focalCenter) {
      flyTo(focalCenter.latitude, focalCenter.longitude, camera.altitude, camera.heading, newPitch, 1.2);
    } else {
      flyTo(camera.latitude, camera.longitude, camera.altitude, camera.heading, newPitch, 1.2);
    }
  };

  const handleCycleProjection = () => {
    const projections: ProjectionType[] = ['3D', 'ColumbusView', '2D'];
    const nextIdx = (projections.indexOf(projection) + 1) % projections.length;
    setProjection(projections[nextIdx]);
  };

  return (
    <aside
      aria-label="Globe navigation controls"
      className="absolute right-2.5 sm:right-4 bottom-11 sm:bottom-12 z-20 flex flex-col gap-2 pointer-events-none"
    >
      <div className="pointer-events-auto flex flex-col gap-1 p-1.5 rounded-xl bg-[#101B2D]/94 border border-[#2A3C58] backdrop-blur-md shadow-[0_14px_36px_rgba(3,7,18,0.55)]">
        {/* Zoom In */}
        <button
          onClick={handleZoomIn}
          disabled={isAtMinScaleLimit}
          className={`w-9 h-9 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
            isAtMinScaleLimit
              ? 'text-[#64748B] opacity-45 cursor-not-allowed'
              : 'text-[#DCE6F2] hover:text-[#C4B5FD] hover:bg-[#1C2C46] cursor-pointer'
          }`}
          title={
            isAtMinScaleLimit
              ? `Zoom In (Limite da camada ativa: ${Math.round(minAltitudeFloor / 1000)} km)`
              : 'Zoom In'
          }
        >
          <Plus className="w-4 h-4" />
        </button>

        {/* Zoom Out */}
        <button
          onClick={handleZoomOut}
          className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[#DCE6F2] hover:text-[#C4B5FD] hover:bg-[#1C2C46] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
          title="Zoom Out"
        >
          <Minus className="w-4 h-4" />
        </button>

        <div className="w-full h-px bg-[#2A3C58] my-0.5" />

        {/* Reset Camera to Global Earth */}
        <button
          onClick={resetGlobalView}
          className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[#DCE6F2] hover:text-[#C4B5FD] hover:bg-[#1C2C46] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
          title={t.modules.planetExplorer.resetCamera}
        >
          <Compass className="w-4 h-4" />
        </button>

        {/* Day / Night Lighting */}
        <button
          onClick={toggleDayNightLighting}
          aria-pressed={isDayNightLightingEnabled}
          className={`w-9 h-9 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center border transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
            isDayNightLightingEnabled
              ? 'text-[#F5B942] bg-[#F5B942]/14 border-[#F5B942]/35'
              : 'text-[#94A3B8] border-transparent hover:text-[#DCE6F2] hover:bg-[#1C2C46]'
          }`}
          title={t.modules.planetExplorer.dayNightLighting}
        >
          {isDayNightLightingEnabled ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Atmosphere */}
        <button
          onClick={toggleAtmosphere}
          aria-pressed={isAtmosphereEnabled}
          className={`w-9 h-9 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center border transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
            isAtmosphereEnabled
              ? 'text-[#A78BFA] bg-[#A78BFA]/15 border-[#A78BFA]/45'
              : 'text-[#94A3B8] border-transparent hover:text-[#DCE6F2] hover:bg-[#1C2C46]'
          }`}
          title={t.modules.planetExplorer.showAtmosphere}
        >
          <Eye className="w-4 h-4" />
        </button>

        {/* Projection Mode Cycle */}
        <button
          onClick={handleCycleProjection}
          className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[11px] font-semibold font-mono tabular-nums text-[#C4B5FD] hover:bg-[#1C2C46] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
          title={`Projection: ${projection} (Click to switch)`}
        >
          {projection === '3D' ? '3D' : projection === 'ColumbusView' ? 'CV' : '2D'}
        </button>

        {/* Orientation Mode Toggle: Precision Nadir (-90°) vs 3D Tilted (-60°) */}
        <button
          onClick={handleToggleOrientation}
          aria-pressed={viewOrientationMode === 'precision'}
          className={`w-9 h-9 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center border transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
            viewOrientationMode === 'precision'
              ? 'text-[#A78BFA] bg-[#A78BFA]/15 border-[#A78BFA]/45 hover:bg-[#A78BFA]/22'
              : 'text-[#DCE6F2] bg-[#152238] border-[#2A3C58] hover:border-[#A78BFA]/45'
          }`}
          title={`Orientation Mode: ${viewOrientationMode === 'precision' ? 'Precision Nadir (-90°)' : '3D Tilted (-60°)'} (Click to toggle)`}
        >
          <Crosshair className="w-4 h-4" />
        </button>

        <div className="w-full h-px bg-[#2A3C58] my-0.5" />

        {/* Fullscreen */}
        <button
          onClick={toggleFullscreen}
          aria-pressed={isFullscreen}
          className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[#DCE6F2] hover:text-[#C4B5FD] hover:bg-[#1C2C46] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Exploration'}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  );
};
