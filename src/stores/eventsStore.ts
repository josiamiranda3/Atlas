/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { create } from 'zustand';
import { NaturalEvent, NaturalEventsFilter } from '@/types/events';
import { normalizeAndDeduplicateEvents } from '@/core/services/eventDeduplicationService';

interface EventsState {
  events: NaturalEvent[];
  selectedEvent: NaturalEvent | null;
  filter: NaturalEventsFilter;
  isLoading: boolean;
  errorMessage: string | null;

  setEvents: (events: NaturalEvent[]) => void;
  upsertEvents: (incomingEvents: NaturalEvent[]) => void;
  setSelectedEvent: (event: NaturalEvent | null) => void;
  setFilter: (filter: Partial<NaturalEventsFilter>) => void;
  setLoading: (loading: boolean) => void;
  setError: (err: string | null) => void;
  clearEvents: () => void;
}

export const useEventsStore = create<EventsState>((set) => ({
  events: [],
  selectedEvent: null,
  filter: {
    category: 'all',
    timeRangeHours: 168, // 7 days default
    status: 'active',
    minMagnitude: 0,
    searchQuery: '',
  },
  isLoading: false,
  errorMessage: null,

  setEvents: (rawEvents) =>
    set((state) => {
      const deduplicated = normalizeAndDeduplicateEvents(rawEvents);
      const updatedSelected = state.selectedEvent
        ? deduplicated.find((e) => e.id === state.selectedEvent!.id) || state.selectedEvent
        : null;
      return {
        events: deduplicated,
        selectedEvent: updatedSelected,
      };
    }),

  upsertEvents: (incomingEvents) =>
    set((state) => {
      const deduplicated = normalizeAndDeduplicateEvents(incomingEvents, state.events);
      const updatedSelected = state.selectedEvent
        ? deduplicated.find((e) => e.id === state.selectedEvent!.id) || state.selectedEvent
        : null;
      return {
        events: deduplicated,
        selectedEvent: updatedSelected,
      };
    }),

  setSelectedEvent: (selectedEvent) => set({ selectedEvent }),
  setFilter: (newFilter) =>
    set((state) => ({
      filter: { ...state.filter, ...newFilter },
    })),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (errorMessage) => set({ errorMessage }),
  clearEvents: () => set({ events: [], selectedEvent: null }),
}));
