import React from 'react';
import { Navigation } from 'lucide-react';
import { NaturalEvent } from '@/types/events';
import { getEventCategoryBadgeClass } from '../utils/naturalEventsUtils';

interface NaturalEventCardProps {
  event: NaturalEvent;
  isSelected: boolean;
  onSelect: (event: NaturalEvent) => void;
}

export const NaturalEventCard: React.FC<NaturalEventCardProps> = ({
  event,
  isSelected,
  onSelect,
}) => {
  return (
    <button
      onClick={() => onSelect(event)}
      aria-pressed={isSelected}
      className={`w-full p-3 rounded-xl border text-left transition-all group flex items-start justify-between gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]/60 ${
        isSelected
          ? 'bg-[#F87171]/15 border-[#F87171]'
          : 'bg-[#1C2C46]/50 hover:bg-[#1C2C46]/85 border-[#2A3C58] hover:border-[#F87171]/40'
      }`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span
            className={`px-1.5 py-0.5 rounded text-[9px] font-mono uppercase font-bold border ${getEventCategoryBadgeClass(
              event.category
            )}`}
          >
            {event.category}
          </span>
          {event.magnitude !== undefined && (
            <span className="text-[11px] font-bold font-mono tabular-nums text-[#F87171]">
              M {event.magnitude}
            </span>
          )}
        </div>
        <h4 className="text-xs font-semibold text-[#DCE6F2] truncate group-hover:text-[#F87171] transition-colors">
          {event.title}
        </h4>
        <p className="text-[10px] text-[#94A3B8] font-mono tabular-nums mt-0.5">
          {new Date(event.occurredAt).toLocaleDateString()} · {event.coordinates.latitude.toFixed(2)}°,{' '}
          {event.coordinates.longitude.toFixed(2)}°
        </p>
      </div>

      <Navigation className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#F87171] opacity-0 group-hover:opacity-100 transition-all shrink-0 mt-2" />
    </button>
  );
};
