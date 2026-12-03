import { create } from 'zustand';
import { GeoLocation, CountryRecord } from '@/types/geospatial';

interface LocationState {
  selectedLocation: GeoLocation | null;
  selectedCountry: CountryRecord | null;
  clickedCoordinates: { latitude: number; longitude: number; altitude?: number } | null;
  searchQuery: string;
  isSearchModalOpen: boolean;
  isQuickFlyOpen: boolean;
  isContextPanelOpen: boolean;

  setSelectedLocation: (location: GeoLocation | null) => void;
  setSelectedCountry: (country: CountryRecord | null) => void;
  setClickedCoordinates: (coords: { latitude: number; longitude: number; altitude?: number } | null) => void;
  setSearchQuery: (query: string) => void;
  setIsSearchModalOpen: (open: boolean) => void;
  setIsQuickFlyOpen: (open: boolean) => void;
  setIsContextPanelOpen: (open: boolean) => void;
}

export const useLocationStore = create<LocationState>((set) => ({
  selectedLocation: null,
  selectedCountry: null,
  clickedCoordinates: null,
  searchQuery: '',
  isSearchModalOpen: false,
  isQuickFlyOpen: false,
  isContextPanelOpen: false,

  setSelectedLocation: (location) =>
    set({
      selectedLocation: location,
      isContextPanelOpen: !!location,
    }),
  setSelectedCountry: (country) => set({ selectedCountry: country }),
  setClickedCoordinates: (coords) => set({ clickedCoordinates: coords }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setIsSearchModalOpen: (isSearchModalOpen) => set({ isSearchModalOpen }),
  setIsQuickFlyOpen: (isQuickFlyOpen) => set({ isQuickFlyOpen }),
  setIsContextPanelOpen: (isContextPanelOpen) => set({ isContextPanelOpen }),
}));
