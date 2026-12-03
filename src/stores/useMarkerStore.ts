import { create } from 'zustand';
import { getStoredBookmarks } from '@/core/utilities/storage';

export type MarkerCategory =
  | 'search_result'
  | 'saved_location'
  | 'custom_marker'
  | 'natural_event'
  | 'discovery'
  | 'satellite';

export interface MarkerItem {
  id: string;
  label: string;
  category: MarkerCategory;
  latitude: number;
  longitude: number;
  altitude?: number;
  visible: boolean;
  isTemporary?: boolean;
  color?: string; // e.g. '#00E5FF' (cyan)
  metadata?: {
    countryCode?: string;
    countryName?: string;
    adminArea?: string;
    description?: string;
    sourceProvider?: string;
    score?: number;
    [key: string]: unknown;
  };
  createdAt: string;
}

interface MarkerState {
  markers: MarkerItem[];
  activeFocusedMarkerId: string | null;
  categoryVisibility: Record<MarkerCategory, boolean>;

  addMarker: (marker: Omit<MarkerItem, 'createdAt'> & { createdAt?: string }) => MarkerItem;
  updateMarker: (id: string, updates: Partial<MarkerItem>) => void;
  removeMarker: (id: string) => void;
  clearTemporaryMarkers: () => void;
  setMarkerVisibility: (category: MarkerCategory, visible: boolean) => void;
  focusMarker: (id: string | null) => void;
  restoreSavedMarkers: () => Promise<void>;
  getMarkerById: (id: string) => MarkerItem | undefined;
}

export const useMarkerStore = create<MarkerState>((set, get) => ({
  markers: [],
  activeFocusedMarkerId: null,
  categoryVisibility: {
    search_result: true,
    saved_location: true,
    custom_marker: true,
    natural_event: true,
    discovery: true,
    satellite: true,
  },

  addMarker: (markerData) => {
    // If it's a search_result or custom_marker, we can clear existing temporary search markers if requested
    const newMarker: MarkerItem = {
      ...markerData,
      color: markerData.color || '#00E5FF',
      createdAt: markerData.createdAt || new Date().toISOString(),
    };

    set((state) => {
      // Remove any existing marker with the same ID
      const filtered = state.markers.filter((m) => m.id !== newMarker.id);
      return {
        markers: [...filtered, newMarker],
        activeFocusedMarkerId: newMarker.id,
      };
    });

    return newMarker;
  },

  updateMarker: (id, updates) => {
    set((state) => ({
      markers: state.markers.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    }));
  },

  removeMarker: (id) => {
    set((state) => ({
      markers: state.markers.filter((m) => m.id !== id),
      activeFocusedMarkerId: state.activeFocusedMarkerId === id ? null : state.activeFocusedMarkerId,
    }));
  },

  clearTemporaryMarkers: () => {
    set((state) => ({
      markers: state.markers.filter((m) => !m.isTemporary && m.category !== 'search_result'),
    }));
  },

  setMarkerVisibility: (category, visible) => {
    set((state) => ({
      categoryVisibility: {
        ...state.categoryVisibility,
        [category]: visible,
      },
    }));
  },

  focusMarker: (id) => {
    set({ activeFocusedMarkerId: id });
  },

  restoreSavedMarkers: async () => {
    try {
      const stored = await getStoredBookmarks();
      const savedMarkers: MarkerItem[] = stored.map((b) => ({
        id: `saved_${b.id}`,
        label: b.title,
        category: 'saved_location',
        latitude: b.coordinates.latitude,
        longitude: b.coordinates.longitude,
        altitude: b.coordinates.altitude || 0,
        visible: true,
        isTemporary: false,
        color: '#56D6A0', // emerald/mint for saved locations
        metadata: {
          description: b.notes,
          sourceProvider: 'Exploration Journal (IndexedDB)',
        },
        createdAt: b.createdAt,
      }));

      set((state) => {
        // Keep non-saved markers and append restored saved markers
        const nonSaved = state.markers.filter((m) => m.category !== 'saved_location');
        return { markers: [...nonSaved, ...savedMarkers] };
      });
    } catch (err) {
      console.warn('Failed to restore saved markers from storage', err);
    }
  },

  getMarkerById: (id) => {
    return get().markers.find((m) => m.id === id);
  },
}));
