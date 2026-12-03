import { create } from 'zustand';
import { GeographicLayer } from '@/types/layers';
import { getDefaultGibsObservationDate } from '@/geo-engine/imagery/gibsImageryService';

const DEFAULT_OBSERVATION_DATE = getDefaultGibsObservationDate();

export const DEFAULT_LAYERS: GeographicLayer[] = [
  {
    id: 'osm-standard',
    name: 'OpenStreetMap Global Cartography',
    description: 'High-detail open geospatial cartography and borders.',
    category: 'basemap',
    provider: 'osm',
    enabled: true,
    opacity: 0.9,
    timeSupported: false,
    available: true,
    attribution: '© OpenStreetMap contributors',
    source: {
      provider: 'OpenStreetMap Foundation',
      sourceUrl: 'https://tile.openstreetmap.org/',
      retrievedAt: new Date().toISOString(),
      license: 'Open Data Commons Open Database License (ODbL)',
    },
  },
  {
    id: 'nasa-gibs-modis-truecolor',
    name: 'NASA GIBS MODIS Terra Corrected Reflectance',
    description: 'Natural color daily satellite mosaic from NASA EOSDIS Terra spacecraft.',
    category: 'satellite',
    provider: 'nasa-gibs',
    wmtsLayerName: 'MODIS_Terra_CorrectedReflectance_TrueColor',
    format: 'image/jpeg',
    tileMatrixSet: 'GoogleMapsCompatible_Level9',
    maxLevel: 9,
    enabled: false,
    opacity: 0.85,
    timeSupported: true,
    currentTime: DEFAULT_OBSERVATION_DATE,
    available: true,
    attribution: 'NASA Global Imagery Browse Services (GIBS)',
    source: {
      provider: 'NASA EOSDIS GIBS',
      sourceUrl: 'https://gibs.earthdata.nasa.gov/',
      retrievedAt: new Date().toISOString(),
      attribution: 'NASA EOSDIS GIBS',
    },
  },
  {
    id: 'nasa-gibs-viirs-night-lights',
    name: 'NASA VIIRS City Lights / Earth at Night',
    description: 'Nocturnal view of anthropogenic illumination and atmospheric emissions.',
    category: 'satellite',
    provider: 'nasa-gibs',
    wmtsLayerName: 'VIIRS_CityLights_2012',
    format: 'image/jpeg',
    tileMatrixSet: 'GoogleMapsCompatible_Level8',
    maxLevel: 8,
    enabled: false,
    opacity: 0.9,
    timeSupported: false,
    available: true,
    attribution: 'NASA GIBS / NOAA Suomi NPP VIIRS',
    source: {
      provider: 'NASA GIBS',
      sourceUrl: 'https://gibs.earthdata.nasa.gov/',
      retrievedAt: new Date().toISOString(),
    },
  },
  {
    id: 'nasa-gibs-thermal-anomalies',
    name: 'NASA MODIS Thermal Anomalies & Wildfires',
    description: 'Active thermal anomalies, hot spots, and active volcanic/biomass burns.',
    category: 'environmental',
    provider: 'nasa-gibs',
    wmtsLayerName: 'MODIS_Terra_Thermal_Anomalies_All',
    format: 'image/png',
    tileMatrixSet: '2km',
    maxLevel: 7,
    enabled: false,
    opacity: 0.85,
    timeSupported: true,
    currentTime: DEFAULT_OBSERVATION_DATE,
    available: true,
    attribution: 'NASA EOSDIS GIBS MODIS Fire & Thermal Anomalies',
    source: {
      provider: 'NASA GIBS',
      sourceUrl: 'https://gibs.earthdata.nasa.gov/',
      retrievedAt: new Date().toISOString(),
    },
  },
  {
    id: 'gebco-bathymetry',
    name: 'GEBCO Global Ocean Bathymetry',
    description: 'Terrain and ocean floor depth contours based on GEBCO/NOAA bathymetry.',
    category: 'ocean',
    provider: 'bathymetry',
    enabled: false,
    opacity: 0.75,
    timeSupported: false,
    available: true,
    attribution: 'GEBCO / British Oceanographic Data Centre / NOAA',
    source: {
      provider: 'GEBCO / BODC',
      sourceUrl: 'https://www.gebco.net/',
      retrievedAt: new Date().toISOString(),
    },
  },
];

interface LayersState {
  layers: GeographicLayer[];
  selectedDate: string; // YYYY-MM-DD
  isLayerDrawerOpen: boolean;

  setLayerEnabled: (id: string, enabled: boolean) => void;
  setLayerOpacity: (id: string, opacity: number) => void;
  setSelectedDate: (date: string) => void;
  setIsLayerDrawerOpen: (open: boolean) => void;
  toggleLayer: (id: string) => void;
}

export const useLayersStore = create<LayersState>((set) => ({
  layers: DEFAULT_LAYERS,
  selectedDate: DEFAULT_OBSERVATION_DATE,
  isLayerDrawerOpen: false,

  setLayerEnabled: (id, enabled) =>
    set((state) => ({
      layers: state.layers.map((l) => (l.id === id ? { ...l, enabled } : l)),
    })),
  setLayerOpacity: (id, opacity) =>
    set((state) => ({
      layers: state.layers.map((l) => (l.id === id ? { ...l, opacity } : l)),
    })),
  setSelectedDate: (date) =>
    set((state) => ({
      selectedDate: date,
      layers: state.layers.map((l) => (l.timeSupported ? { ...l, currentTime: date } : l)),
    })),
  setIsLayerDrawerOpen: (open) => set({ isLayerDrawerOpen: open }),
  toggleLayer: (id) =>
    set((state) => ({
      layers: state.layers.map((l) => (l.id === id ? { ...l, enabled: !l.enabled } : l)),
    })),
}));
