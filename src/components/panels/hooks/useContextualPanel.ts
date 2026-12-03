import { useState, useRef, useEffect, useCallback } from 'react';
import { useLocationStore } from '@/stores/locationStore';
import { useEventsStore } from '@/stores/eventsStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { ActiveContextualTarget } from '../types/contextualPanel.types';

export interface UseContextualPanelResult {
  activeTarget: ActiveContextualTarget | null;
  copied: boolean;
  bookmarked: boolean;
  handleClose: () => void;
  handleCopyCoords: (lat: number, lon: number) => void;
  triggerBookmarkedFeedback: () => void;
}

/**
 * Resolves the currently active contextual target following strict original precedence:
 * continent > natural event > administrative region > city > country > marker > location.
 * Also encapsulates shared close/dismissal, clipboard copy feedback, and bookmark feedback.
 */
export function useContextualPanel(): UseContextualPanelResult {
  const {
    selectedLocation,
    setSelectedLocation,
    selectedCountry: locSelectedCountry,
    setSelectedCountry: setLocSelectedCountry,
    setIsContextPanelOpen,
  } = useLocationStore();

  const {
    selectedContinent,
    selectedCountry: geoSelectedCountry,
    selectedRegion,
    selectedCity,
    selectedMarker,
    clearAllSelections,
  } = useGeographicSelectionStore();

  const { selectedEvent, setSelectedEvent } = useEventsStore();

  const [copied, setCopied] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bookmarkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (bookmarkTimerRef.current) clearTimeout(bookmarkTimerRef.current);
    };
  }, []);

  const activeCountry = geoSelectedCountry || locSelectedCountry;

  let activeTarget: ActiveContextualTarget | null = null;
  if (selectedContinent) {
    activeTarget = { kind: 'continent', data: selectedContinent };
  } else if (selectedEvent) {
    activeTarget = { kind: 'event', data: selectedEvent };
  } else if (selectedRegion) {
    activeTarget = { kind: 'region', data: selectedRegion };
  } else if (selectedCity) {
    activeTarget = { kind: 'city', data: selectedCity };
  } else if (activeCountry) {
    activeTarget = { kind: 'country', data: activeCountry };
  } else if (selectedMarker) {
    activeTarget = { kind: 'marker', data: selectedMarker };
  } else if (selectedLocation) {
    activeTarget = { kind: 'location', data: selectedLocation };
  }

  const handleClose = useCallback(() => {
    setIsContextPanelOpen(false);
    setSelectedLocation(null);
    setLocSelectedCountry(null);
    setSelectedEvent(null);
    clearAllSelections();
    setBookmarked(false);
  }, [
    setIsContextPanelOpen,
    setSelectedLocation,
    setLocSelectedCountry,
    setSelectedEvent,
    clearAllSelections,
  ]);

  const handleCopyCoords = useCallback((lat: number, lon: number) => {
    const text = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  }, []);

  const triggerBookmarkedFeedback = useCallback(() => {
    setBookmarked(true);
    if (bookmarkTimerRef.current) clearTimeout(bookmarkTimerRef.current);
    bookmarkTimerRef.current = setTimeout(() => setBookmarked(false), 2000);
  }, []);

  return {
    activeTarget,
    copied,
    bookmarked,
    handleClose,
    handleCopyCoords,
    triggerBookmarkedFeedback,
  };
}
