import { create } from 'zustand';
import { CountryRecord, GeoCoordinates, GeoLocation } from '@/types/geospatial';
import { AdministrativeRegion } from '@/data-access/geography/administrativeDataset';
import { GeographicSearchResult } from '@/types/search';
import { ContinentGeometry } from '@/data-access/geography/continentDataset';
import { MarkerItem } from './useMarkerStore';

export type SelectionMode = 'all' | 'countries' | 'regions' | 'cities' | 'markers';

export interface HoveredFeatureInfo {
  type: 'country' | 'region' | 'city' | 'feature' | 'marker' | 'coordinate' | 'continent';
  name: string;
  countryName?: string;
  coordinates: GeoCoordinates;
}

export interface ActiveSelectionMarker {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  altitude?: number;
  category?: string;
  color?: string;
  formattedCoords?: string;
  visible: boolean;
}

interface GeographicSelectionState {
  selectedContinent: ContinentGeometry | null;
  selectedCountry: CountryRecord | null;
  selectedRegion: AdministrativeRegion | null;
  selectedCity: GeographicSearchResult | null;
  selectedFeature: GeoLocation | null;
  selectedMarker: MarkerItem | null;
  selectedLocationMarker: ActiveSelectionMarker | null;
  hoveredFeature: HoveredFeatureInfo | null;
  cameraCenter: GeoCoordinates | null;
  cameraAltitude: number | null;
  pointerCoordinates: GeoCoordinates | null;
  activeSelectionMode: SelectionMode;
  isContextPanelOpen: boolean;

  setSelectedContinent: (continent: ContinentGeometry | null) => void;
  setSelectedCountry: (country: CountryRecord | null) => void;
  setSelectedRegion: (region: AdministrativeRegion | null) => void;
  setSelectedCity: (city: GeographicSearchResult | null) => void;
  setSelectedFeature: (feature: GeoLocation | null) => void;
  setSelectedMarker: (marker: MarkerItem | null) => void;
  setSelectedLocationMarker: (marker: ActiveSelectionMarker | null) => void;
  clearSelectedLocationMarker: () => void;
  setHoveredFeature: (hovered: HoveredFeatureInfo | null) => void;
  setCameraCenter: (coords: GeoCoordinates | null) => void;
  setCameraAltitude: (altitude: number | null) => void;
  setPointerCoordinates: (coords: GeoCoordinates | null) => void;
  setActiveSelectionMode: (mode: SelectionMode) => void;
  setIsContextPanelOpen: (isOpen: boolean) => void;
  clearAllSelections: () => void;
}

export const useGeographicSelectionStore = create<GeographicSelectionState>((set) => ({
  selectedContinent: null,
  selectedCountry: null,
  selectedRegion: null,
  selectedCity: null,
  selectedFeature: null,
  selectedMarker: null,
  selectedLocationMarker: null,
  hoveredFeature: null,
  cameraCenter: null,
  cameraAltitude: null,
  pointerCoordinates: null,
  activeSelectionMode: 'all',
  isContextPanelOpen: false,

  setSelectedLocationMarker: (selectedLocationMarker) => set({ selectedLocationMarker }),
  clearSelectedLocationMarker: () => set({ selectedLocationMarker: null }),

  setSelectedContinent: (continent) => {
    set({
      selectedContinent: continent,
      selectedCountry: null,
      selectedRegion: null,
      selectedCity: null,
      selectedFeature: null,
      selectedMarker: null,
      isContextPanelOpen: !!continent,
    });
  },

  setSelectedCountry: (country) => {
    set({
      selectedCountry: country,
      selectedContinent: null,
      selectedRegion: null,
      selectedCity: null,
      selectedFeature: null,
      selectedMarker: null,
      isContextPanelOpen: !!country,
    });
  },

  setSelectedRegion: (region) => {
    set({
      selectedRegion: region,
      selectedContinent: null,
      selectedCity: null,
      selectedFeature: null,
      selectedMarker: null,
      isContextPanelOpen: !!region,
    });
  },

  setSelectedCity: (city) => {
    set({
      selectedCity: city,
      selectedContinent: null,
      selectedCountry: null,
      selectedRegion: null,
      selectedFeature: null,
      selectedMarker: null,
      isContextPanelOpen: !!city,
    });
  },

  setSelectedFeature: (feature) => {
    set({
      selectedFeature: feature,
      selectedContinent: null,
      selectedCity: null,
      selectedRegion: null,
      selectedCountry: null,
      selectedMarker: null,
      isContextPanelOpen: !!feature,
    });
  },

  setSelectedMarker: (marker) => {
    set({
      selectedMarker: marker,
      isContextPanelOpen: !!marker,
    });
  },

  setHoveredFeature: (hoveredFeature) => set({ hoveredFeature }),
  setCameraCenter: (cameraCenter) => set({ cameraCenter }),
  setCameraAltitude: (cameraAltitude) => set({ cameraAltitude }),
  setPointerCoordinates: (pointerCoordinates) => set({ pointerCoordinates }),
  setActiveSelectionMode: (activeSelectionMode) => set({ activeSelectionMode }),
  setIsContextPanelOpen: (isContextPanelOpen) => set({ isContextPanelOpen }),

  clearAllSelections: () => {
    set({
      selectedContinent: null,
      selectedCountry: null,
      selectedRegion: null,
      selectedCity: null,
      selectedFeature: null,
      selectedMarker: null,
      selectedLocationMarker: null,
      isContextPanelOpen: false,
    });
  },
}));
