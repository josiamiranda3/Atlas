import React from 'react';
import { Copy, Check } from 'lucide-react';
import { formatCoordinates } from '@/core/utilities/geodesic';

const HOVER_ACCENT_CLASSES: Record<'cyan' | 'purple' | 'emerald', string> = {
  cyan: 'hover:text-[#C4B5FD]',
  purple: 'hover:text-[#C4B5FD]',
  emerald: 'hover:text-[#34D399]',
};

export interface CoordinateRowProps {
  label: string;
  latitude: number;
  longitude: number;
  copied?: boolean;
  onCopy?: (lat: number, lon: number) => void;
  hoverAccent?: 'cyan' | 'purple' | 'emerald';
  displayMode?: 'decimal' | 'fixed4';
}

/**
 * Shared coordinate readout row with optional clipboard copy button.
 */
export const CoordinateRow: React.FC<CoordinateRowProps> = ({
  label,
  latitude,
  longitude,
  copied = false,
  onCopy,
  hoverAccent = 'cyan',
  displayMode = 'decimal',
}) => {
  const formattedText =
    displayMode === 'fixed4'
      ? `${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°`
      : formatCoordinates(latitude, longitude, 'decimal');

  return (
    <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#080F1E]/75 border border-[#2A3C58] text-xs font-mono tabular-nums">
      <span className="text-[#64748B] text-[10px] uppercase tracking-wider">{label}</span>
      <span className="text-[#DCE6F2]">{formattedText}</span>
      {onCopy && (
        <button
          onClick={() => onCopy(latitude, longitude)}
          className={`p-1 rounded text-[#94A3B8] ${HOVER_ACCENT_CLASSES[hoverAccent]} transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60`}
          title="Copy coordinates"
          aria-label="Copy coordinates"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-[#34D399]" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
      )}
    </div>
  );
};
