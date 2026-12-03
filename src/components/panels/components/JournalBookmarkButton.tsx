import React from 'react';
import { BookMarked } from 'lucide-react';

export interface JournalBookmarkButtonProps {
  bookmarked: boolean;
  onClick: () => void;
}

/**
 * Shared "Save to Journal" action button with emerald confirmation state.
 */
export const JournalBookmarkButton: React.FC<JournalBookmarkButtonProps> = ({
  bookmarked,
  onClick,
}) => {
  return (
    <button
      onClick={onClick}
      aria-pressed={bookmarked}
      className={`p-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]/60 ${
        bookmarked
          ? 'bg-[#34D399]/18 border-[#34D399] text-[#34D399]'
          : 'bg-[#1C2C46] hover:bg-[#2A3C58]/80 border-[#2A3C58] text-[#DCE6F2]'
      }`}
      title="Save to Journal"
      aria-label="Save to Journal"
    >
      <BookMarked className="w-4 h-4" />
    </button>
  );
};
