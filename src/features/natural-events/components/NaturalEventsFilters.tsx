import React from 'react';
import { NaturalEventCategory, NaturalEventsFilter } from '@/types/events';

interface CategoryLabels {
  earthquakes: string;
  wildfires: string;
  severeStorms: string;
  volcanoes: string;
  eventCount: string;
}

interface NaturalEventsFiltersProps {
  filter: NaturalEventsFilter;
  onUpdateFilter: (patch: Partial<NaturalEventsFilter>) => void;
  filteredCount: number;
  labels: CategoryLabels;
}

export const NaturalEventsFilters: React.FC<NaturalEventsFiltersProps> = ({
  filter,
  onUpdateFilter,
  filteredCount,
  labels,
}) => {
  const categoryButtons: Array<{ id: NaturalEventCategory | 'all'; label: string }> = [
    { id: 'all', label: 'All Events' },
    { id: 'earthquakes', label: labels.earthquakes },
    { id: 'wildfires', label: labels.wildfires },
    { id: 'severeStorms', label: labels.severeStorms },
    { id: 'volcanoes', label: labels.volcanoes },
  ];

  return (
    <>
      {/* Category Filter Buttons */}
      <div className="flex flex-wrap gap-1.5">
        {categoryButtons.map((btn) => (
          <button
            key={btn.id}
            onClick={() => onUpdateFilter({ category: btn.id })}
            aria-pressed={filter.category === btn.id}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]/60 ${
              filter.category === btn.id
                ? 'bg-[#F87171]/15 border-[#F87171] text-[#F87171] font-semibold'
                : 'bg-[#1C2C46]/55 border-[#2A3C58] text-[#94A3B8] hover:text-[#DCE6F2] hover:border-[#F87171]/40'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Magnitude filter for earthquakes */}
      {filter.category === 'earthquakes' && (
        <div className="p-2.5 rounded-xl bg-[#1C2C46]/55 border border-[#2A3C58] flex items-center justify-between text-xs">
          <span className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
            Min Mag: {filter.minMagnitude ? filter.minMagnitude.toFixed(1) : '0.0'}
          </span>
          <input
            type="range"
            min="0"
            max="7"
            step="0.5"
            value={filter.minMagnitude || 0}
            onChange={(e) => onUpdateFilter({ minMagnitude: parseFloat(e.target.value) })}
            className="w-32 accent-[#F87171] h-1 bg-[#080F1E] rounded-lg cursor-pointer"
          />
        </div>
      )}

      {/* Status counts */}
      <div className="text-[11px] font-mono tabular-nums text-[#64748B] flex items-center justify-between">
        <span>
          {filteredCount} {labels.eventCount}
        </span>
        <span className="text-[#34D399]">USGS + NASA EONET LIVE</span>
      </div>
    </>
  );
};
