import React from 'react';
import { Ruler, Download, Info } from 'lucide-react';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { translations } from '@/core/config/i18n';
import { useMeasurementLab } from './hooks/useMeasurementLab';
import { MeasurementActiveCard } from './components/MeasurementActiveCard';

export const MeasurementLabView: React.FC = () => {
  const { language } = usePreferencesStore();
  const t = translations[language];
  const measLabels = t.modules.measurementLab;

  const {
    mode,
    setMode,
    activePoints,
    totalDistanceMeters,
    totalAreaM2,
    unit,
    setUnit,
    removeLastPoint,
    clearActiveMeasurement,
    completedMeasurements,
    labelInput,
    setLabelInput,
    savedSuccess,
    handleSave,
    handleExportGeoJson,
  } = useMeasurementLab();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h3 className="text-xs font-bold font-space text-[#A78BFA] uppercase tracking-[0.12em] flex items-center gap-2">
          <Ruler className="w-4 h-4 text-[#A78BFA]" />
          {measLabels.title}
        </h3>
        <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
          {measLabels.desc}
        </p>
      </div>

      {/* Tool Selection Tabs */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => setMode('distance')}
          aria-pressed={mode === 'distance'}
          className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
            mode === 'distance'
              ? 'atlas-tab-active'
              : 'atlas-tab'
          }`}
        >
          {measLabels.distanceTool}
        </button>
        <button
          onClick={() => setMode('area')}
          aria-pressed={mode === 'area'}
          className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
            mode === 'area'
              ? 'atlas-tab-active'
              : 'atlas-tab'
          }`}
        >
          {measLabels.areaTool}
        </button>
      </div>

      {/* Instruction alert */}
      {mode !== 'idle' ? (
        <div className="p-3 rounded-xl bg-[#A78BFA]/12 border border-[#A78BFA]/40 text-xs text-[#C4B5FD] flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-[#34D399] shrink-0" />
          <span>{measLabels.clickGlobeToAddPoints}</span>
        </div>
      ) : (
        <div className="p-3 atlas-card-inset text-xs text-[#94A3B8] text-center">
          Select Distance or Area mode to begin measuring on the globe.
        </div>
      )}

      {/* Results Display */}
      {activePoints.length > 0 && (
        <MeasurementActiveCard
          mode={mode}
          pointsCount={activePoints.length}
          unit={unit}
          onChangeUnit={setUnit}
          totalDistanceMeters={totalDistanceMeters}
          totalAreaM2={totalAreaM2}
          labelInput={labelInput}
          onLabelChange={setLabelInput}
          savedSuccess={savedSuccess}
          onUndo={removeLastPoint}
          onClear={clearActiveMeasurement}
          onSave={handleSave}
          labels={{
            pointsCount: measLabels.pointsCount,
            totalDistance: measLabels.totalDistance,
            totalArea: measLabels.totalArea,
            clearMeasurements: measLabels.clearMeasurements,
          }}
        />
      )}

      {/* Export Button */}
      <button
        onClick={handleExportGeoJson}
        disabled={activePoints.length === 0 && completedMeasurements.length === 0}
        className="w-full py-2 px-3 rounded-xl atlas-btn-secondary text-xs flex items-center justify-center gap-2"
      >
        <Download className="w-3.5 h-3.5" />
        {measLabels.exportGeoJson}
      </button>

      {/* Scientific disclaimer */}
      <div className="p-3 atlas-card-inset text-[10px] text-[#94A3B8] space-y-1">
        <div className="flex items-center gap-1.5 text-[#DCE6F2] font-semibold">
          <Info className="w-3 h-3 text-[#A78BFA]" />
          <span>WGS84 Geodesic Guarantee</span>
        </div>
        <p className="leading-relaxed">{measLabels.geodesicNote}</p>
      </div>
    </div>
  );
};
