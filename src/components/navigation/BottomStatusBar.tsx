import React from 'react';
import { useExplorerStore } from '@/stores/explorerStore';
import { useLocationStore } from '@/stores/locationStore';
import { useEventsStore } from '@/stores/eventsStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { translations } from '@/core/config/i18n';
import { formatCoordinates, formatDistance } from '@/core/utilities/geodesic';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';

export const BottomStatusBar: React.FC = () => {
  const camera = useExplorerStore((s) => s.camera);
  const projection = useExplorerStore((s) => s.projection);
  const tilesLoadingCount = useExplorerStore((s) => s.tilesLoadingCount);
  const viewOrientationMode = useExplorerStore((s) => s.viewOrientationMode);
  const toggleViewOrientationMode = useExplorerStore((s) => s.toggleViewOrientationMode);

  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const locCountry = useLocationStore((s) => s.selectedCountry);
  const clickedCoordinates = useLocationStore((s) => s.clickedCoordinates);

  const selectedLocationMarker = useGeographicSelectionStore((s) => s.selectedLocationMarker);
  const geoCountry = useGeographicSelectionStore((s) => s.selectedCountry);
  const selectedRegion = useGeographicSelectionStore((s) => s.selectedRegion);
  const selectedCity = useGeographicSelectionStore((s) => s.selectedCity);
  const selectedMarker = useGeographicSelectionStore((s) => s.selectedMarker);
  const cameraCenter = useGeographicSelectionStore((s) => s.cameraCenter);
  const pointerCoordinates = useGeographicSelectionStore((s) => s.pointerCoordinates);

  const selectedEvent = useEventsStore((s) => s.selectedEvent);
  const language = usePreferencesStore((s) => s.language);
  const measurementUnit = usePreferencesStore((s) => s.measurementUnit);
  const showCoordinatesHUD = usePreferencesStore((s) => s.showCoordinatesHUD);

  const t = translations[language];

  if (!showCoordinatesHUD) return null;

  // 1. Identify Prominent Active Target (if any)
  let targetName: string | null = null;
  let targetCategory: string | null = null;
  let targetLat: number | null = null;
  let targetLon: number | null = null;

  if (selectedLocationMarker) {
    targetName = selectedLocationMarker.name;
    targetCategory = selectedLocationMarker.category || 'Target';
    targetLat = selectedLocationMarker.latitude;
    targetLon = selectedLocationMarker.longitude;
  } else if (selectedEvent) {
    targetName = selectedEvent.title;
    targetCategory = selectedEvent.category;
    targetLat = selectedEvent.coordinates.latitude;
    targetLon = selectedEvent.coordinates.longitude;
  } else if (selectedCity) {
    targetName = selectedCity.name;
    targetCategory = 'city';
    targetLat = selectedCity.latitude;
    targetLon = selectedCity.longitude;
  } else if (selectedRegion) {
    targetName = `${selectedRegion.name} [${selectedRegion.code}]`;
    targetCategory = 'region';
    targetLat = selectedRegion.centroid.latitude;
    targetLon = selectedRegion.centroid.longitude;
  } else if (geoCountry || locCountry) {
    const c = geoCountry || locCountry!;
    targetName = `${c.namePt || c.name} [${c.iso2}]`;
    targetCategory = 'country';
    targetLat = c.centroid.latitude;
    targetLon = c.centroid.longitude;
  } else if (selectedMarker) {
    targetName = selectedMarker.label;
    targetCategory = selectedMarker.category;
    targetLat = selectedMarker.latitude;
    targetLon = selectedMarker.longitude;
  } else if (selectedLocation) {
    targetName = selectedLocation.name;
    targetCategory = selectedLocation.category || 'feature';
    targetLat = selectedLocation.latitude;
    targetLon = selectedLocation.longitude;
  } else if (clickedCoordinates) {
    targetName = 'Clicked Point';
    targetCategory = 'coordinate';
    targetLat = clickedCoordinates.latitude;
    targetLon = clickedCoordinates.longitude;
  }

  // 2. Center Focal Ground Coordinates (Look-At Center)
  const focalLat = cameraCenter ? cameraCenter.latitude : camera.latitude;
  const focalLon = cameraCenter ? cameraCenter.longitude : camera.longitude;
  const formattedFocal = formatCoordinates(focalLat, focalLon, 'decimal');

  // 3. Physical Camera In-Orbit Coordinates & Altitude
  const formattedAltitude = formatDistance(camera.altitude, measurementUnit);

  return (
    <footer
      role="status"
      aria-label="Geographic Telemetry HUD"
      className="absolute bottom-0 left-0 right-0 z-30 h-8 px-3 sm:px-4 flex items-center justify-between gap-2 bg-[#080F1E]/95 border-t border-[#2A3C58] backdrop-blur-md text-[11px] font-mono tabular-nums text-[#94A3B8] select-none pointer-events-none"
    >
      {/* SECTION A: Target Focus & Ground Focal Center */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 pointer-events-auto overflow-hidden min-w-0">
        {/* Prominent Selected Target */}
        {targetName && targetLat !== null && targetLon !== null ? (
          <div className="flex items-center gap-1.5 shrink-0 min-w-0">
            <span className="text-[#A78BFA] text-[9px]" aria-hidden="true">◆</span>
            <span className="text-[#64748B] font-medium uppercase tracking-wider text-[10px]">TARGET</span>
            <span className="text-[#DCE6F2] font-medium truncate max-w-[120px] sm:max-w-[200px]" title={targetName}>
              {targetName}
            </span>
            <span className="text-[#F5B942] hidden md:inline">
              {targetLat.toFixed(4)}°, {targetLon.toFixed(4)}°
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 shrink-0 text-[#94A3B8]">
            <span className="text-[#64748B] text-[10px] uppercase tracking-wider">TARGET</span>
            <span className="text-[#DCE6F2]/85 hidden sm:inline">FREE EXPLORATION</span>
          </div>
        )}

        <span className="text-[#2A3C58] hidden lg:inline" aria-hidden="true">|</span>

        {/* Viewport Focal Center (True ground center point on globe) */}
        <div className="hidden lg:flex items-center gap-1.5 shrink-0">
          <span className="text-[#64748B] text-[10px] uppercase">FOCAL</span>
          <span className="text-[#DCE6F2]">{formattedFocal}</span>
        </div>

        {/* Cursor Coordinates on Hover */}
        {pointerCoordinates && (
          <div className="hidden 2xl:flex items-center gap-1.5 text-[#94A3B8] shrink-0">
            <span className="text-[#2A3C58]" aria-hidden="true">|</span>
            <span className="text-[#64748B] text-[10px] uppercase">CURSOR</span>
            <span className="text-[#C4B5FD]">
              {pointerCoordinates.latitude.toFixed(3)}°, {pointerCoordinates.longitude.toFixed(3)}°
            </span>
          </div>
        )}
      </div>

      {/* SECTION B: Physical Camera Space State & Flight Telemetry */}
      <div className="hidden md:flex items-center gap-3 pointer-events-auto shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[#64748B] text-[10px] uppercase">CAM</span>
          <span className="text-[#DCE6F2]">
            {camera.latitude.toFixed(2)}°, {camera.longitude.toFixed(2)}°
          </span>
          <span className="text-[#2A3C58]" aria-hidden="true">·</span>
          <span className="text-[#64748B] text-[10px] uppercase">{t.telemetry.altitude}</span>
          <span className="text-[#C4B5FD] font-medium">{formattedAltitude}</span>
          <span className="text-[#2A3C58]" aria-hidden="true">·</span>
          <span className="text-[#64748B] text-[10px]">HDG</span>
          <span className="text-[#DCE6F2]">{camera.heading}°</span>
          <span className="text-[#2A3C58]" aria-hidden="true">·</span>
          <span className="text-[#64748B] text-[10px]">PITCH</span>
          <span className="text-[#DCE6F2]">{camera.pitch}°</span>
        </div>
      </div>

      {/* SECTION C: Orientation Mode, Tile Sync & Projection Status */}
      <div className="flex items-center gap-2 sm:gap-3 pointer-events-auto shrink-0">
        <span className="text-[#C4B5FD] text-[10px] md:hidden">{formattedAltitude}</span>

        {/* Orientation Mode Toggle: Precision Nadir (-90°) vs 3D Tilted (-60°) */}
        <button
          onClick={toggleViewOrientationMode}
          className="px-2 py-0.5 rounded-md bg-[#152238] border border-[#2A3C58] hover:border-[#A78BFA]/55 hover:bg-[#1C2C46] text-[10px] font-medium text-[#DCE6F2] hover:text-[#C4B5FD] transition-colors duration-150 cursor-pointer flex items-center gap-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
          title={`Orientation Mode: ${viewOrientationMode === 'precision' ? 'Precision Nadir (-90°)' : '3D Tilted (-60°)'} (Click to toggle)`}
        >
          <span className="text-[#94A3B8] text-[9px]">PITCH</span>
          <span>{viewOrientationMode === 'precision' ? 'NADIR -90°' : '3D -60°'}</span>
        </button>

        {/* Tile Loading Progress Indicator */}
        <div
          className="hidden sm:flex items-center gap-1.5 text-[10px] whitespace-nowrap"
          title={tilesLoadingCount > 0 ? `${tilesLoadingCount} high-resolution tiles loading` : 'All cartographic tiles loaded'}
        >
          {tilesLoadingCount > 0 ? (
            <>
              <span className="text-[#F5B942]" aria-hidden="true">◐</span>
              <span className="text-[#F5B942] font-medium">TILES: SYNCING ({tilesLoadingCount})</span>
            </>
          ) : (
            <>
              <span className="text-[#34D399]" aria-hidden="true">●</span>
              <span className="text-[#34D399] font-medium">TILES: READY</span>
            </>
          )}
        </div>

        <span className="text-[#2A3C58] hidden sm:inline" aria-hidden="true">|</span>

        {/* Projection Indicator */}
        <span className="text-[#A78BFA] font-semibold text-[10px] tracking-wide whitespace-nowrap">
          {projection}
        </span>
      </div>
    </footer>
  );
};
