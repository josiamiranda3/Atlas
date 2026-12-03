import React, { Suspense, lazy, useEffect, useState } from 'react';
import { CesiumGlobe } from '@/geo-engine/cesium-adapter/CesiumGlobe';
import { TopNavBar } from '@/components/navigation/TopNavBar';
import { SideNav } from '@/components/navigation/SideNav';
import { BottomStatusBar } from '@/components/navigation/BottomStatusBar';
import { GlobeControls } from '@/components/controls/GlobeControls';
import { useExplorerStore } from '@/stores/explorerStore';
import { useLocationStore } from '@/stores/locationStore';
import { useLayersStore } from '@/stores/layersStore';
import { useEventsStore } from '@/stores/eventsStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { PlanetExplorerView } from '@/features/planet-explorer/PlanetExplorerView';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const SatelliteVisionView = lazy(() =>
  import('@/features/satellite-vision/SatelliteVisionView').then((m) => ({ default: m.SatelliteVisionView }))
);
const WeatherClimateView = lazy(() =>
  import('@/features/weather-climate/WeatherClimateView').then((m) => ({ default: m.WeatherClimateView }))
);
const NaturalEventsView = lazy(() =>
  import('@/features/natural-events/NaturalEventsView').then((m) => ({ default: m.NaturalEventsView }))
);
const OceanExplorerView = lazy(() =>
  import('@/features/ocean-explorer/OceanExplorerView').then((m) => ({ default: m.OceanExplorerView }))
);
const SpaceObservatoryView = lazy(() =>
  import('@/features/space-observatory/SpaceObservatoryView').then((m) => ({ default: m.SpaceObservatoryView }))
);
const GeographicDiscoveryView = lazy(() =>
  import('@/features/geographic-discovery/GeographicDiscoveryView').then((m) => ({ default: m.GeographicDiscoveryView }))
);
const EarthTimelineView = lazy(() =>
  import('@/features/earth-timeline/EarthTimelineView').then((m) => ({ default: m.EarthTimelineView }))
);
const MeasurementLabView = lazy(() =>
  import('@/features/measurement-lab/MeasurementLabView').then((m) => ({ default: m.MeasurementLabView }))
);
const ExplorationJournalView = lazy(() =>
  import('@/features/exploration-journal/ExplorationJournalView').then((m) => ({ default: m.ExplorationJournalView }))
);

const ContextualPanel = lazy(() =>
  import('@/components/panels/ContextualPanel').then((m) => ({ default: m.ContextualPanel }))
);
const LayerManagerDrawer = lazy(() =>
  import('@/components/panels/LayerManagerDrawer').then((m) => ({ default: m.LayerManagerDrawer }))
);
const SearchModal = lazy(() =>
  import('@/components/panels/SearchModal').then((m) => ({ default: m.SearchModal }))
);
const QuickFlyModal = lazy(() =>
  import('@/components/panels/QuickFlyModal').then((m) => ({ default: m.QuickFlyModal }))
);
const SettingsModal = lazy(() =>
  import('@/components/panels/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);

const ModuleLoadingFallback: React.FC = () => (
  <div className="py-10 text-center text-xs font-mono text-[#94A3B8]">
    Loading module...
  </div>
);

export const ExplorerLayout: React.FC = () => {
  const activeModule = useExplorerStore((s) => s.activeModule);
  const isPanelCollapsed = useExplorerStore((s) => s.isLeftPanelCollapsed);
  const setIsPanelCollapsed = useExplorerStore((s) => s.setIsLeftPanelCollapsed);
  const isSearchModalOpen = useLocationStore((s) => s.isSearchModalOpen);
  const setIsSearchModalOpen = useLocationStore((s) => s.setIsSearchModalOpen);
  const isQuickFlyOpen = useLocationStore((s) => s.isQuickFlyOpen);
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const locSelectedCountry = useLocationStore((s) => s.selectedCountry);
  const isLayerDrawerOpen = useLayersStore((s) => s.isLayerDrawerOpen);
  const selectedEvent = useEventsStore((s) => s.selectedEvent);
  const selectedContinent = useGeographicSelectionStore((s) => s.selectedContinent);
  const geoSelectedCountry = useGeographicSelectionStore((s) => s.selectedCountry);
  const selectedRegion = useGeographicSelectionStore((s) => s.selectedRegion);
  const selectedCity = useGeographicSelectionStore((s) => s.selectedCity);
  const selectedMarker = useGeographicSelectionStore((s) => s.selectedMarker);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const hasActiveContext = Boolean(
    selectedContinent ||
      selectedEvent ||
      selectedRegion ||
      selectedCity ||
      geoSelectedCountry ||
      locSelectedCountry ||
      selectedMarker ||
      selectedLocation
  );

  // Global Cmd/Ctrl+K shortcut handler while keeping SearchModal lazy-loaded
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchModalOpen(!useLocationStore.getState().isSearchModalOpen);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [setIsSearchModalOpen]);

  // Render the appropriate active module panel
  const renderModuleView = () => {
    switch (activeModule) {
      case 'explore':
        return <PlanetExplorerView />;
      case 'satellite':
        return <SatelliteVisionView />;
      case 'weather':
        return <WeatherClimateView />;
      case 'events':
        return <NaturalEventsView />;
      case 'oceans':
        return <OceanExplorerView />;
      case 'space':
        return <SpaceObservatoryView />;
      case 'discover':
        return <GeographicDiscoveryView />;
      case 'timeline':
        return <EarthTimelineView />;
      case 'measure':
        return <MeasurementLabView />;
      case 'journal':
        return <ExplorationJournalView />;
      default:
        return <PlanetExplorerView />;
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#080F1E] text-[#DCE6F2] font-sans">
      {/* 3D Central CesiumJS Globe Viewport */}
      <main className="absolute inset-0 z-0">
        <CesiumGlobe />
      </main>

      {/* Top Floating Navigation */}
      <TopNavBar onOpenSettings={() => setIsSettingsOpen(true)} />

      {/* Left Floating Rail */}
      <SideNav />

      {/* Floating Active Feature Dock (Left-docked next to rail) */}
      <section
        aria-label="Active Module Drawer"
        className={`absolute top-16 sm:top-[4.25rem] bottom-11 sm:bottom-12 z-20 transition-all duration-200 ease-out pointer-events-none ${
          isPanelCollapsed
            ? 'left-14 sm:left-16 -translate-x-full opacity-0 pointer-events-none'
            : 'left-[3.75rem] right-[4.25rem] sm:right-auto sm:left-[4.5rem] sm:w-[23rem] opacity-100'
        }`}
      >
        <div className="pointer-events-auto h-full flex flex-col rounded-xl bg-[#101B2D]/94 border border-[#2A3C58] backdrop-blur-md shadow-[0_18px_44px_rgba(3,7,18,0.58)] overflow-hidden">
          <div className="h-px w-full bg-gradient-to-r from-transparent via-[#A78BFA]/45 to-transparent shrink-0" />
          <div className="flex-1 p-4 overflow-y-auto">
            <Suspense fallback={<ModuleLoadingFallback />}>
              {renderModuleView()}
            </Suspense>
          </div>
        </div>
      </section>

      {/* Panel Collapse / Expand toggle button */}
      <button
        onClick={() => setIsPanelCollapsed(!isPanelCollapsed)}
        aria-expanded={!isPanelCollapsed}
        aria-label={isPanelCollapsed ? 'Expand Module Panel' : 'Collapse Module Panel'}
        className={`absolute top-1/2 -translate-y-1/2 z-25 h-10 w-5 flex items-center justify-center rounded-r-lg bg-[#152238]/95 border-y border-r border-[#2A3C58] text-[#94A3B8] hover:text-[#C4B5FD] hover:bg-[#1C2C46] backdrop-blur-md transition-all duration-150 shadow-lg pointer-events-auto cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
          isPanelCollapsed
            ? 'left-[3.5rem] sm:left-16'
            : 'left-[calc(100vw_-_4.25rem)] sm:left-[27.5rem]'
        }`}
        title={isPanelCollapsed ? 'Expand Module Panel' : 'Collapse Module Panel'}
      >
        {isPanelCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </button>

      {/* Right Contextual Feature Panel (Selected Entity, Event or Weather) */}
      {hasActiveContext && (
        <Suspense fallback={null}>
          <ContextualPanel />
        </Suspense>
      )}

      {/* Right Top Layer Manager Drawer */}
      {isLayerDrawerOpen && (
        <Suspense fallback={null}>
          <LayerManagerDrawer />
        </Suspense>
      )}

      {/* Bottom Right Floating Globe Controls */}
      <GlobeControls />

      {/* Bottom Geospatial Telemetry Status Bar */}
      <BottomStatusBar />

      {/* Modals & Dialogs */}
      {isSearchModalOpen && (
        <Suspense fallback={null}>
          <SearchModal />
        </Suspense>
      )}
      {isQuickFlyOpen && (
        <Suspense fallback={null}>
          <QuickFlyModal />
        </Suspense>
      )}
      {isSettingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
        </Suspense>
      )}
    </div>
  );
};
