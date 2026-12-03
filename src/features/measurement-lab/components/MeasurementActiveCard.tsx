import React from 'react';
import { Trash2, Undo, Save } from 'lucide-react';
import { formatDistance, formatArea } from '@/core/utilities/geodesic';

interface MeasurementCardLabels {
  pointsCount: string;
  totalDistance: string;
  totalArea: string;
  clearMeasurements: string;
}

interface MeasurementActiveCardProps {
  mode: 'distance' | 'area' | 'idle';
  pointsCount: number;
  unit: 'metric' | 'imperial';
  onChangeUnit: (unit: 'metric' | 'imperial') => void;
  totalDistanceMeters: number;
  totalAreaM2: number;
  labelInput: string;
  onLabelChange: (val: string) => void;
  savedSuccess: boolean;
  onUndo: () => void;
  onClear: () => void;
  onSave: () => void;
  labels: MeasurementCardLabels;
}

export const MeasurementActiveCard: React.FC<MeasurementActiveCardProps> = ({
  mode,
  pointsCount,
  unit,
  onChangeUnit,
  totalDistanceMeters,
  totalAreaM2,
  labelInput,
  onLabelChange,
  savedSuccess,
  onUndo,
  onClear,
  onSave,
  labels,
}) => {
  return (
    <div className="p-4 rounded-xl bg-[#1C2C46]/80 border border-[#A78BFA]/40 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="atlas-section-label tabular-nums">
          {labels.pointsCount}: {pointsCount}
        </span>
        <div className="flex items-center gap-1 bg-[#080F1E]/85 p-0.5 rounded-md border border-[#2A3C58] text-[10px] font-mono text-[#94A3B8]">
          <button
            onClick={() => onChangeUnit('metric')}
            aria-pressed={unit === 'metric'}
            className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
              unit === 'metric' ? 'bg-[#A78BFA]/20 text-[#C4B5FD] font-bold' : 'hover:text-[#DCE6F2]'
            }`}
          >
            KM / M
          </button>
          <button
            onClick={() => onChangeUnit('imperial')}
            aria-pressed={unit === 'imperial'}
            className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
              unit === 'imperial' ? 'bg-[#A78BFA]/20 text-[#C4B5FD] font-bold' : 'hover:text-[#DCE6F2]'
            }`}
          >
            MI / FT
          </button>
        </div>
      </div>

      <div>
        <span className="atlas-section-label">{labels.totalDistance}</span>
        <p className="text-2xl font-bold font-space text-[#DCE6F2] tabular-nums mt-0.5">
          {formatDistance(totalDistanceMeters, unit)}
        </p>
      </div>

      {mode === 'area' && (
        <div className="pt-2.5 border-t border-[#2A3C58]">
          <span className="atlas-section-label">{labels.totalArea}</span>
          <p className="text-2xl font-bold font-space text-[#34D399] tabular-nums mt-0.5">
            {formatArea(totalAreaM2, unit)}
          </p>
        </div>
      )}

      {/* Controls: Undo & Clear */}
      <div className="flex items-center gap-2 pt-2.5 border-t border-[#2A3C58]">
        <button
          onClick={onUndo}
          className="flex-1 py-1.5 px-2 rounded-lg atlas-btn-secondary text-xs flex items-center justify-center gap-1"
        >
          <Undo className="w-3.5 h-3.5" />
          Undo Vertex
        </button>
        <button
          onClick={onClear}
          className="flex-1 py-1.5 px-2 rounded-lg bg-[#101B2D] hover:bg-[#1C2C46] border border-[#2A3C58] hover:border-[#F87171]/45 text-xs font-semibold text-[#F87171] flex items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]/60"
        >
          <Trash2 className="w-3.5 h-3.5" />
          {labels.clearMeasurements}
        </button>
      </div>

      {/* Save measurement */}
      <div className="flex items-center gap-2 pt-2.5 border-t border-[#2A3C58]">
        <input
          type="text"
          value={labelInput}
          onChange={(e) => onLabelChange(e.target.value)}
          placeholder="Measurement label (optional)..."
          className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg atlas-input"
        />
        <button
          onClick={onSave}
          className="py-1.5 px-3 rounded-lg atlas-btn-primary text-xs flex items-center gap-1 shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          {savedSuccess ? 'Saved!' : 'Save'}
        </button>
      </div>
    </div>
  );
};
