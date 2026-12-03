import { create } from 'zustand';
import { CameraState, GeographicBounds } from '@/types/geospatial';

export type AppModuleId =
  | 'explore'
  | 'satellite'
  | 'weather'
  | 'events'
  | 'oceans'
  | 'space'
  | 'discover'
  | 'timeline'
  | 'measure'
  | 'journal';

export type ProjectionType = '3D' | 'ColumbusView' | '2D';

export interface FlyToCommand {
  latitude?: number;
  longitude?: number;
  altitude?: number;         // Camera viewing distance / offset range in meters
  targetAltitude?: number;   // Target 3D altitude in meters above ellipsoid (e.g. 420000 for ISS)
  isOrbital?: boolean;       // True when targeting an orbital object in 3D space
  heading?: number;
  pitch?: number;
  duration?: number;
  rectangle?: GeographicBounds;
  timestamp: number;
}

interface ExplorerState {
  activeModule: AppModuleId;
  camera: CameraState;
  isDayNightLightingEnabled: boolean;
  isAtmosphereEnabled: boolean;
  isStarfieldEnabled: boolean;
  projection: ProjectionType;
  isFullscreen: boolean;
  activeFlyTo: FlyToCommand | null;
  cesiumLoaded: boolean;
  cesiumError: string | null;
  tilesLoadingCount: number;
  viewOrientationMode: 'precision' | 'perspective';
  isLeftPanelCollapsed: boolean;

  setActiveModule: (module: AppModuleId) => void;
  setCamera: (camera: Partial<CameraState>) => void;
  toggleDayNightLighting: () => void;
  toggleAtmosphere: () => void;
  toggleStarfield: () => void;
  setProjection: (proj: ProjectionType) => void;
  toggleFullscreen: () => void;
  setTilesLoadingCount: (count: number) => void;
  setViewOrientationMode: (mode: 'precision' | 'perspective') => void;
  toggleViewOrientationMode: () => void;
  flyTo: (
    lat: number,
    lon: number,
    altitude?: number,
    heading?: number,
    pitch?: number,
    duration?: number,
    targetAltitude?: number,
    isOrbital?: boolean
  ) => void;
  flyToBounds: (
    bounds: GeographicBounds,
    options?: {
      heading?: number;
      pitch?: number;
      duration?: number;
      latitude?: number;
      longitude?: number;
      altitude?: number;
    }
  ) => void;
  setIsLeftPanelCollapsed: (collapsed: boolean) => void;
  clearFlyTo: () => void;
  setCesiumLoaded: (loaded: boolean) => void;
  setCesiumError: (error: string | null) => void;
  resetGlobalView: () => void;
}

export const useExplorerStore = create<ExplorerState>((set) => ({
  activeModule: 'explore',
  camera: {
    latitude: 20.0,
    longitude: 0.0,
    altitude: 20000000, // 20,000 km altitude for high-orbit view
    heading: 0,
    pitch: -90,
    roll: 0,
  },
  isDayNightLightingEnabled: true,
  isAtmosphereEnabled: true,
  isStarfieldEnabled: true,
  projection: '3D',
  isFullscreen: false,
  activeFlyTo: null,
  cesiumLoaded: false,
  cesiumError: null,
  tilesLoadingCount: 0,
  viewOrientationMode: 'perspective',
  isLeftPanelCollapsed: false,

  setActiveModule: (module) => set({ activeModule: module }),
  setIsLeftPanelCollapsed: (isLeftPanelCollapsed) => set({ isLeftPanelCollapsed }),
  setCamera: (cam) =>
    set((state) => ({
      camera: { ...state.camera, ...cam },
    })),
  toggleDayNightLighting: () =>
    set((state) => ({ isDayNightLightingEnabled: !state.isDayNightLightingEnabled })),
  toggleAtmosphere: () =>
    set((state) => ({ isAtmosphereEnabled: !state.isAtmosphereEnabled })),
  toggleStarfield: () =>
    set((state) => ({ isStarfieldEnabled: !state.isStarfieldEnabled })),
  setProjection: (proj) => set({ projection: proj }),
  setTilesLoadingCount: (count) => set({ tilesLoadingCount: Math.max(0, count) }),
  setViewOrientationMode: (mode) => set({ viewOrientationMode: mode }),
  toggleViewOrientationMode: () =>
    set((state) => ({
      viewOrientationMode: state.viewOrientationMode === 'precision' ? 'perspective' : 'precision',
    })),
  toggleFullscreen: () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      set({ isFullscreen: true });
    } else {
      document.exitFullscreen().catch(() => {});
      set({ isFullscreen: false });
    }
  },
  flyTo: (
    latitude,
    longitude,
    altitude = 500000,
    heading = 0,
    pitch = -60,
    duration = 2.5,
    targetAltitude,
    isOrbital
  ) =>
    set({
      activeFlyTo: {
        latitude,
        longitude,
        altitude,
        targetAltitude,
        isOrbital,
        heading,
        pitch,
        duration,
        timestamp: Date.now(),
      },
    }),
  flyToBounds: (bounds, options = {}) =>
    set({
      activeFlyTo: {
        rectangle: bounds,
        latitude: options.latitude,
        longitude: options.longitude,
        altitude: options.altitude,
        heading: options.heading ?? 0,
        pitch: options.pitch ?? -85,
        duration: options.duration ?? 2.5,
        timestamp: Date.now(),
      },
    }),
  clearFlyTo: () => set({ activeFlyTo: null }),
  setCesiumLoaded: (loaded) => set({ cesiumLoaded: loaded }),
  setCesiumError: (error) => set({ cesiumError: error }),
  resetGlobalView: () =>
    set({
      activeFlyTo: {
        latitude: 15.0,
        longitude: 0.0,
        altitude: 22000000,
        heading: 0,
        pitch: -90,
        duration: 2.0,
        timestamp: Date.now(),
      },
    }),
}));
