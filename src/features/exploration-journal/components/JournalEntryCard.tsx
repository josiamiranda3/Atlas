import React from 'react';
import { Navigation, Trash2 } from 'lucide-react';
import { JournalBookmark } from '@/types/journal';
import { formatCoordinates } from '@/core/utilities/geodesic';

interface JournalEntryCardProps {
  bookmark: JournalBookmark;
  flyToTitle: string;
  deleteTitle: string;
  onFlyTo: (bookmark: JournalBookmark) => void;
  onDelete: (id: string) => void;
}

export const JournalEntryCard: React.FC<JournalEntryCardProps> = ({
  bookmark,
  flyToTitle,
  deleteTitle,
  onFlyTo,
  onDelete,
}) => {
  return (
    <div className="p-3 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58] hover:border-[#F5B942]/45 space-y-2 transition-all group">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-xs font-bold font-space text-[#DCE6F2] truncate">{bookmark.title}</h4>
          <p className="text-[10px] text-[#94A3B8] font-mono tabular-nums mt-0.5">
            {formatCoordinates(
              bookmark.coordinates.latitude,
              bookmark.coordinates.longitude,
              'decimal'
            )}
          </p>
        </div>
        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            onClick={() => onFlyTo(bookmark)}
            className="p-1 rounded hover:bg-[#2A3C58]/70 text-[#94A3B8] hover:text-[#F5B942] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942]/60"
            title={flyToTitle}
            aria-label={flyToTitle}
          >
            <Navigation className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(bookmark.id)}
            className="p-1 rounded hover:bg-[#2A3C58]/70 text-[#94A3B8] hover:text-[#F87171] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]/60"
            title={deleteTitle}
            aria-label={deleteTitle}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {bookmark.notes && (
        <p className="text-[11px] text-[#DCE6F2]/85 leading-relaxed bg-[#080F1E]/70 p-2.5 rounded-lg border border-[#2A3C58]">
          {bookmark.notes}
        </p>
      )}

      {bookmark.tags && bookmark.tags.length > 0 && (
        <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] font-mono text-[#F5B942]/90">
          {bookmark.tags.map((tg) => (
            <span key={tg}>#{tg}</span>
          ))}
        </div>
      )}
    </div>
  );
};
