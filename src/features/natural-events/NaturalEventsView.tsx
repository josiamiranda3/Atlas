import React from 'react';
import { Flame, RefreshCw } from 'lucide-react';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { translations } from '@/core/config/i18n';
import { useNaturalEvents } from './hooks/useNaturalEvents';
import { NaturalEventsFilters } from './components/NaturalEventsFilters';
import { NaturalEventCard } from './components/NaturalEventCard';

export const NaturalEventsView: React.FC = () => {
  const { language } = usePreferencesStore();
  const t = translations[language];
  const eventLabels = t.modules.naturalEvents;

  const {
    filteredEvents,
    selectedEvent,
    filter,
    setFilter,
    isLoading,
    errorMessage,
    loadEvents,
    handleSelectEvent,
  } = useNaturalEvents();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-[11px] font-bold font-space text-[#F87171] uppercase tracking-[0.12em] flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#F87171]" />
            {eventLabels.title}
          </h3>
          <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
            {eventLabels.desc}
          </p>
        </div>
        <button
          onClick={loadEvents}
          disabled={isLoading}
          className="p-1.5 rounded-lg atlas-btn-secondary shrink-0"
          title="Reload USGS & NASA feeds"
          aria-label="Reload USGS & NASA feeds"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Category & Magnitude Filters */}
      <NaturalEventsFilters
        filter={filter}
        onUpdateFilter={setFilter}
        filteredCount={filteredEvents.length}
        labels={{
          earthquakes: eventLabels.earthquakes,
          wildfires: eventLabels.wildfires,
          severeStorms: eventLabels.severeStorms,
          volcanoes: eventLabels.volcanoes,
          eventCount: eventLabels.eventCount,
        }}
      />

      {/* Events List */}
      <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
        {isLoading && (
          <div className="py-8 text-center text-xs text-[#94A3B8] font-mono">
            Syncing seismic sensors & satellite thermal feeds...
          </div>
        )}

        {errorMessage && (
          <div className="p-3 rounded-xl bg-[#F87171]/10 border border-[#F87171]/35 text-xs text-[#F87171]">
            {errorMessage}
          </div>
        )}

        {!isLoading &&
          filteredEvents.map((ev) => (
            <NaturalEventCard
              key={ev.id}
              event={ev}
              isSelected={selectedEvent?.id === ev.id}
              onSelect={handleSelectEvent}
            />
          ))}
      </div>
    </div>
  );
};
