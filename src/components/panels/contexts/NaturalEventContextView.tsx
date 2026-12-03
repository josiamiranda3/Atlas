import React from 'react';
import { ExternalLink, Navigation } from 'lucide-react';
import { NaturalEvent } from '@/types/events';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { useExplorerStore } from '@/stores/explorerStore';
import { useJournalStore } from '@/stores/journalStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { translations } from '@/core/config/i18n';
import { PanelShell } from '../components/PanelShell';
import { CoordinateRow } from '../components/CoordinateRow';
import { JournalBookmarkButton } from '../components/JournalBookmarkButton';
import { sanitizeExternalHttpUrl } from '@/core/utilities/urlSanitizer';

export interface NaturalEventContextViewProps {
  event: NaturalEvent;
  bookmarked: boolean;
  onBookmarkFeedback: () => void;
  onClose: () => void;
}

export const NaturalEventContextView: React.FC<NaturalEventContextViewProps> = ({
  event,
  bookmarked,
  onBookmarkFeedback,
  onClose,
}) => {
  const addBookmark = useJournalStore((s) => s.addBookmark);
  const language = usePreferencesStore((s) => s.language);
  const t = translations[language];
  const safeSourceUrl = sanitizeExternalHttpUrl(event.sourceUrl);

  const handleSaveEventToJournal = async () => {
    const camera = useExplorerStore.getState().camera;
    await addBookmark({
      title: event.title,
      notes: `${event.categoryLabel} occurred at ${event.occurredAt}. Magnitude: ${event.magnitude || 'N/A'}. Details: ${event.description || ''}`,
      tags: ['natural-events', event.category],
      category: 'observation',
      coordinates: event.coordinates,
      cameraState: camera,
    });
    onBookmarkFeedback();
  };

  return (
    <PanelShell
      ariaLabel="Natural Event Details"
      accent="rose"
      icon={<span className="w-2 h-2 rounded-full bg-[#F87171] inline-block" />}
      title={event.categoryLabel}
      onClose={onClose}
    >
      <div>
        <h4 className="text-sm font-bold font-space text-[#DCE6F2]">{event.title}</h4>
        <div className="mt-1 flex items-center gap-2 text-xs text-[#94A3B8] font-mono tabular-nums">
          <span>{new Date(event.occurredAt).toLocaleString()}</span>
        </div>
      </div>

      {(event.magnitude !== undefined || event.depthKm !== undefined) && (
        <div className="grid grid-cols-2 gap-2 text-center">
          {event.magnitude !== undefined && (
            <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58]">
              <span className="text-[10px] text-[#64748B] font-mono uppercase">
                {t.modules.naturalEvents.magnitude}
              </span>
              <p className="text-lg font-bold text-[#F87171] font-mono tabular-nums">{event.magnitude}</p>
              <span className="text-[10px] text-[#94A3B8]">
                {event.magnitudeUnit || 'Richter'}
              </span>
            </div>
          )}
          {event.depthKm !== undefined && (
            <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58]">
              <span className="text-[10px] text-[#64748B] font-mono uppercase">
                {t.modules.naturalEvents.depth}
              </span>
              <p className="text-lg font-bold text-[#F5B942] font-mono tabular-nums">{event.depthKm}</p>
              <span className="text-[10px] text-[#94A3B8]">kilometers</span>
            </div>
          )}
        </div>
      )}

      {event.description && (
        <div className="p-3 rounded-xl bg-[#080F1E]/75 border border-[#2A3C58] text-xs text-[#94A3B8] leading-relaxed">
          {event.description}
        </div>
      )}

      <CoordinateRow
        label="COORDS:"
        latitude={event.coordinates.latitude}
        longitude={event.coordinates.longitude}
        displayMode="fixed4"
      />

      <div className="flex items-center gap-2 pt-2.5 border-t border-[#2A3C58]">
        <button
          onClick={() => {
            CameraNavigationService.flyToExactLocation({
              id: event.id,
              name: event.title,
              latitude: event.coordinates.latitude,
              longitude: event.coordinates.longitude,
              category: event.category,
              color: event.category === 'earthquakes' ? '#EF5350' : '#F5A623',
            });
          }}
          className="flex-1 py-2 rounded-lg bg-[#F87171]/18 hover:bg-[#F87171]/28 border border-[#F87171]/55 text-xs font-semibold text-[#F87171] flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]/60"
        >
          <Navigation className="w-3.5 h-3.5" />
          {t.modules.naturalEvents.flyToEvent}
        </button>

        <JournalBookmarkButton bookmarked={bookmarked} onClick={handleSaveEventToJournal} />

        {safeSourceUrl && (
          <a
            href={safeSourceUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="p-2 rounded-lg atlas-btn-secondary"
            title="Source Documentation"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        )}
      </div>
    </PanelShell>
  );
};
