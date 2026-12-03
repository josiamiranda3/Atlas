import React from 'react';
import { GeographicBounds } from '@/types/geospatial';

const EXTENT_ACCENT_CLASSES: Record<'cyan' | 'purple', { border: string; title: string }> = {
  cyan: {
    border: 'border-[#A78BFA]/30',
    title: 'text-[#C4B5FD]',
  },
  purple: {
    border: 'border-[#A78BFA]/35',
    title: 'text-[#C4B5FD]',
  },
};

export interface BoundingExtentBoxProps {
  title: string;
  bounds: GeographicBounds;
  accent?: 'cyan' | 'purple';
}

/**
 * Shared WGS84 EPSG:4326 North/South/West/East bounding extent box
 * used by Continent, Administrative Region, and Country contextual views.
 */
export const BoundingExtentBox: React.FC<BoundingExtentBoxProps> = ({
  title,
  bounds,
  accent = 'cyan',
}) => {
  const styles = EXTENT_ACCENT_CLASSES[accent];

  return (
    <div
      className={`p-3 rounded-xl bg-[#080F1E]/75 border ${styles.border} text-xs font-mono tabular-nums space-y-1`}
    >
      <div
        className={`flex items-center justify-between ${styles.title} font-semibold text-[10px] uppercase tracking-wider`}
      >
        <span>{title}</span>
        <span className="text-[#34D399] font-normal">WGS84 EPSG:4326</span>
      </div>
      <div className="grid grid-cols-2 gap-1 text-[11px] text-[#DCE6F2] pt-1">
        <div>North: {bounds.north.toFixed(2)}°</div>
        <div>South: {bounds.south.toFixed(2)}°</div>
        <div>West: {bounds.west.toFixed(2)}°</div>
        <div>East: {bounds.east.toFixed(2)}°</div>
      </div>
    </div>
  );
};
