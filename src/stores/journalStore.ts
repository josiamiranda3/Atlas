import { create } from 'zustand';
import { JournalBookmark } from '@/types/journal';
import { getStoredBookmarks, saveStoredBookmark, deleteStoredBookmark } from '@/core/utilities/storage';

interface JournalState {
  bookmarks: JournalBookmark[];
  isLoading: boolean;
  selectedBookmark: JournalBookmark | null;

  loadBookmarks: () => Promise<void>;
  addBookmark: (bookmark: Omit<JournalBookmark, 'id' | 'createdAt' | 'updatedAt'>) => Promise<JournalBookmark>;
  updateBookmark: (id: string, updates: Partial<JournalBookmark>) => Promise<void>;
  deleteBookmark: (id: string) => Promise<void>;
  setSelectedBookmark: (bookmark: JournalBookmark | null) => void;
  exportJournalAsJson: () => string;
  importJournalFromJson: (jsonStr: string) => Promise<number>;
}

export const useJournalStore = create<JournalState>((set, get) => ({
  bookmarks: [],
  isLoading: false,
  selectedBookmark: null,

  loadBookmarks: async () => {
    set({ isLoading: true });
    try {
      const stored = await getStoredBookmarks();
      set({ bookmarks: stored, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  addBookmark: async (data) => {
    const newBookmark: JournalBookmark = {
      ...data,
      id: `bm_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await saveStoredBookmark(newBookmark);
    set((state) => ({ bookmarks: [newBookmark, ...state.bookmarks] }));
    return newBookmark;
  },

  updateBookmark: async (id, updates) => {
    const existing = get().bookmarks.find((b) => b.id === id);
    if (!existing) return;

    const updated: JournalBookmark = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    await saveStoredBookmark(updated);
    set((state) => ({
      bookmarks: state.bookmarks.map((b) => (b.id === id ? updated : b)),
      selectedBookmark: get().selectedBookmark?.id === id ? updated : get().selectedBookmark,
    }));
  },

  deleteBookmark: async (id) => {
    await deleteStoredBookmark(id);
    set((state) => ({
      bookmarks: state.bookmarks.filter((b) => b.id !== id),
      selectedBookmark: get().selectedBookmark?.id === id ? null : get().selectedBookmark,
    }));
  },

  setSelectedBookmark: (selectedBookmark) => set({ selectedBookmark }),

  exportJournalAsJson: () => {
    const data = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      appName: 'ATLAS EARTH',
      bookmarks: get().bookmarks,
    };
    return JSON.stringify(data, null, 2);
  },

  importJournalFromJson: async (jsonStr) => {
    const MAX_JSON_BYTES = 5 * 1024 * 1024;
    const MAX_IMPORT_ENTRIES = 2000;
    const VALID_CATEGORIES = new Set<JournalBookmark['category']>([
      'observation',
      'field-study',
      'geology',
      'weather',
      'expedition',
    ]);

    try {
      if (typeof jsonStr !== 'string' || jsonStr.length === 0 || jsonStr.length > MAX_JSON_BYTES) {
        throw new Error('Invalid or oversized JSON payload');
      }

      const parsed: unknown = JSON.parse(jsonStr);
      const incoming = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { bookmarks?: unknown }).bookmarks)
        ? (parsed as { bookmarks: unknown[] }).bookmarks
        : null;

      if (!Array.isArray(incoming)) throw new Error('Invalid format');
      if (incoming.length > MAX_IMPORT_ENTRIES) {
        throw new Error('Too many journal entries in import payload');
      }

      let count = 0;
      for (const rawItem of incoming) {
        if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) continue;
        const item = rawItem as Record<string, unknown>;

        const title = typeof item.title === 'string' ? item.title.trim().slice(0, 300) : '';
        const coords =
          item.coordinates && typeof item.coordinates === 'object' && !Array.isArray(item.coordinates)
            ? (item.coordinates as Record<string, unknown>)
            : null;
        if (!title || !coords) continue;

        const lat = Number(coords.latitude);
        const lon = Number(coords.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
          continue;
        }

        const coordAlt = Number(coords.altitude);
        const rawCam =
          item.cameraState && typeof item.cameraState === 'object' && !Array.isArray(item.cameraState)
            ? (item.cameraState as Record<string, unknown>)
            : null;

        const camAlt = rawCam && Number.isFinite(Number(rawCam.altitude)) ? Number(rawCam.altitude) : 500000;
        const camLat = rawCam && Number.isFinite(Number(rawCam.latitude)) ? Math.max(-90, Math.min(90, Number(rawCam.latitude))) : lat;
        const camLon = rawCam && Number.isFinite(Number(rawCam.longitude)) ? Math.max(-180, Math.min(180, Number(rawCam.longitude))) : lon;
        const camHeading = rawCam && Number.isFinite(Number(rawCam.heading)) ? Number(rawCam.heading) : 0;
        const camPitch = rawCam && Number.isFinite(Number(rawCam.pitch)) ? Number(rawCam.pitch) : -60;
        const camRoll = rawCam && Number.isFinite(Number(rawCam.roll)) ? Number(rawCam.roll) : 0;

        const rawId = typeof item.id === 'string' ? item.id.trim() : '';
        const safeId =
          rawId &&
          rawId.length <= 100 &&
          rawId !== '__proto__' &&
          rawId !== 'constructor' &&
          rawId !== 'prototype' &&
          /^[a-zA-Z0-9_-]+$/.test(rawId)
            ? rawId
            : `bm_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

        const tags = Array.isArray(item.tags)
          ? item.tags
              .filter((t): t is string => typeof t === 'string')
              .map((t) => t.trim().slice(0, 60))
              .filter(Boolean)
              .slice(0, 25)
          : [];

        const activeLayers = Array.isArray(item.activeLayers)
          ? item.activeLayers
              .filter((l): l is string => typeof l === 'string')
              .map((l) => l.trim().slice(0, 100))
              .filter(Boolean)
              .slice(0, 25)
          : [];

        const category =
          typeof item.category === 'string' && VALID_CATEGORIES.has(item.category as JournalBookmark['category'])
            ? (item.category as JournalBookmark['category'])
            : 'observation';

        const createdAt =
          typeof item.createdAt === 'string' && !Number.isNaN(Date.parse(item.createdAt))
            ? item.createdAt
            : new Date().toISOString();

        const bookmark: JournalBookmark = {
          id: safeId,
          title,
          notes: typeof item.notes === 'string' ? item.notes.slice(0, 5000) : '',
          tags,
          category,
          coordinates: {
            latitude: lat,
            longitude: lon,
            ...(Number.isFinite(coordAlt) ? { altitude: coordAlt } : {}),
          },
          cameraState: {
            latitude: camLat,
            longitude: camLon,
            altitude: camAlt,
            heading: camHeading,
            pitch: camPitch,
            roll: camRoll,
          },
          activeLayers,
          createdAt,
          updatedAt: new Date().toISOString(),
        };

        await saveStoredBookmark(bookmark);
        count++;
      }

      await get().loadBookmarks();
      return count;
    } catch (e) {
      console.error('Import failed', e);
      throw e;
    }
  },
}));
