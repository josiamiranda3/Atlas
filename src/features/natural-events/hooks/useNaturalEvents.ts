import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useEventsStore } from '@/stores/eventsStore';
import { fetchUsgsEarthquakes } from '@/data-access/usgs/earthquakeAdapter';
import { fetchNasaEonetEvents } from '@/data-access/nasa/eonetAdapter';
import { NaturalEvent } from '@/types/events';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { filterNaturalEvents, getEventMarkerColor } from '../utils/naturalEventsUtils';

export function useNaturalEvents() {
  const {
    events,
    upsertEvents,
    selectedEvent,
    setSelectedEvent,
    filter,
    setFilter,
    isLoading,
    setLoading,
    errorMessage,
    setError,
  } = useEventsStore();

  const requestIdRef = useRef(0);

  const loadEvents = useCallback(async () => {
    const currentReqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const [usgsEvents, eonetEvents] = await Promise.allSettled([
        fetchUsgsEarthquakes('all_day'),
        fetchNasaEonetEvents('open', 40),
      ]);

      if (currentReqId !== requestIdRef.current) return;

      const incoming: NaturalEvent[] = [];

      if (usgsEvents.status === 'fulfilled') {
        incoming.push(...usgsEvents.value);
      } else {
        console.warn('USGS feed load issue:', usgsEvents.reason);
      }

      if (eonetEvents.status === 'fulfilled') {
        incoming.push(...eonetEvents.value);
      } else {
        console.warn('EONET feed load issue:', eonetEvents.reason);
      }

      upsertEvents(incoming);
    } catch (err: unknown) {
      if (currentReqId !== requestIdRef.current) return;
      const msg = err instanceof Error ? err.message : 'Failed to fetch natural events';
      setError(msg);
    } finally {
      if (currentReqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [setError, setLoading, upsertEvents]);

  useEffect(() => {
    if (events.length === 0) {
      loadEvents();
    }
    return () => {
      // Invalidate any in-flight request on unmount
      requestIdRef.current += 1;
    };
  }, []);

  const filteredEvents = useMemo(
    () => filterNaturalEvents(events, filter),
    [events, filter]
  );

  const handleSelectEvent = (ev: NaturalEvent) => {
    setSelectedEvent(ev);
    CameraNavigationService.flyToExactLocation({
      id: ev.id,
      name: ev.title,
      latitude: ev.coordinates.latitude,
      longitude: ev.coordinates.longitude,
      category: ev.category,
      properties: { magnitude: ev.magnitude, depthKm: ev.depthKm },
      color: getEventMarkerColor(ev.category),
    });
  };

  return {
    filteredEvents,
    selectedEvent,
    filter,
    setFilter,
    isLoading,
    errorMessage,
    loadEvents,
    handleSelectEvent,
  };
}
