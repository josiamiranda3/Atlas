import React from 'react';
import { X, Layers, Calendar, CheckCircle2 } from 'lucide-react';
import { useLayersStore } from '@/stores/layersStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { translations } from '@/core/config/i18n';
import { useExplorerStore } from '@/stores/explorerStore';
import {
  getGibsLayerResolutionInfo,
  getResolvedTrueColorSensorInfo,
  isTrueColorGibsLayer,
} from '@/geo-engine/imagery/gibsImageryService';
import {
  computeScaleAwareImageryComposition,
  getLayerScalePolicy,
} from '@/geo-engine/imagery/imageryResolutionPolicy';

export const LayerManagerDrawer: React.FC = () => {
  const {
    layers,
    selectedDate,
    isLayerDrawerOpen,
    setIsLayerDrawerOpen,
    toggleLayer,
    setLayerOpacity,
    setSelectedDate,
  } = useLayersStore();
  const cameraAltitude = useExplorerStore((state) => state.camera.altitude);
  const { language } = usePreferencesStore();
  const t = translations[language];

  if (!isLayerDrawerOpen) return null;

  const composition = computeScaleAwareImageryComposition({
    layers,
    cameraAltitudeMeters: cameraAltitude,
    selectedDate,
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Geographic Layer Manager"
      className="absolute top-16 sm:top-[4.25rem] right-2.5 sm:right-4 z-40 w-[calc(100vw_-_4.75rem)] max-w-[23rem] sm:w-96 rounded-xl bg-[#101B2D]/96 border border-[#2A3C58] backdrop-blur-xl shadow-2xl shadow-black/55 overflow-hidden flex flex-col max-h-[calc(100vh_-_7.5rem)]"
    >
      <div className="h-px w-full bg-gradient-to-r from-transparent via-[#A78BFA]/55 to-transparent shrink-0" />
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#152238]/85 border-b border-[#2A3C58]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-6 h-6 rounded-md bg-[#A78BFA]/12 border border-[#A78BFA]/35 flex items-center justify-center shrink-0">
            <Layers className="w-3.5 h-3.5 text-[#A78BFA]" />
          </div>
          <h3 className="text-[11px] font-bold font-space text-[#DCE6F2] uppercase tracking-[0.14em] truncate">
            {t.modules.satelliteVision.activeLayers}
          </h3>
        </div>
        <button
          onClick={() => setIsLayerDrawerOpen(false)}
          aria-label="Close layer manager"
          className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#DCE6F2] hover:bg-[#1C2C46] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Observation Date Selector for GIBS */}
      <div className="px-4 py-2.5 bg-[#080F1E]/70 border-b border-[#2A3C58] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#94A3B8] font-medium">
          <Calendar className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />
          <span>{t.modules.satelliteVision.selectDate}</span>
        </div>
        <input
          type="date"
          value={selectedDate}
          max={new Date().toISOString().split('T')[0]}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="px-2.5 py-1 text-xs rounded-lg bg-[#152238] border border-[#2A3C58] text-[#DCE6F2] focus:outline-none focus-visible:border-[#A78BFA] focus:border-[#A78BFA] font-mono tabular-nums transition-colors"
        />
      </div>

      {/* Layers List */}
      <div className="p-3.5 space-y-2.5 overflow-y-auto">
        {layers.map((layer) => {
          const sensorInfo = isTrueColorGibsLayer(layer.wmtsLayerName)
            ? getResolvedTrueColorSensorInfo(layer.wmtsLayerName!, selectedDate)
            : null;
          const resolutionInfo = getGibsLayerResolutionInfo(
            layer,
            selectedDate,
            cameraAltitude
          );
          const decision = composition.decisions.get(layer.id);
          const policy = getLayerScalePolicy(layer);
          const safeAltMeters = policy?.safeDisplayAltitudeMeters ?? 0;
          const isAtAdaptiveFloor =
            layer.enabled && safeAltMeters > 0 && cameraAltitude <= safeAltMeters * 1.15;
          const displayName = sensorInfo ? sensorInfo.displayName : layer.name;
          const displayDescription = sensorInfo ? sensorInfo.description : layer.description;
          const displayAttribution = sensorInfo ? sensorInfo.attribution : layer.attribution;

          return (
          <div
            key={layer.id}
            className={`p-3 rounded-xl border transition-all ${
              layer.enabled
                ? 'bg-[#1C2C46]/70 border-[#A78BFA]/45 shadow-sm shadow-[#A78BFA]/10'
                : 'bg-[#080F1E]/60 border-[#2A3C58]/80 opacity-85 hover:opacity-100'
            }`}
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2.5">
                <button
                  onClick={() => toggleLayer(layer.id)}
                  aria-pressed={layer.enabled}
                  aria-label={displayName}
                  className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
                    layer.enabled
                      ? 'bg-[#A78BFA] text-[#080F1E] font-bold'
                      : 'border border-[#2A3C58] bg-[#101B2D] hover:border-[#A78BFA]/60'
                  }`}
                >
                  {layer.enabled && <CheckCircle2 className="w-3.5 h-3.5" />}
                </button>
                <div className="min-w-0">
                  <h4 className="text-xs font-semibold text-[#DCE6F2] leading-snug">
                    {displayName}
                  </h4>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5 leading-snug">
                    {displayDescription}
                  </p>
                </div>
              </div>
            </div>

            {/* Opacity slider */}
            {layer.enabled && (
              <div className="mt-3 pt-2.5 border-t border-[#2A3C58]/80 flex items-center gap-3">
                <span className="text-[10px] text-[#94A3B8] font-mono tabular-nums uppercase tracking-wider whitespace-nowrap">
                  {t.modules.satelliteVision.opacity}: {Math.round(layer.opacity * 100)}%
                </span>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={layer.opacity}
                  onChange={(e) => setLayerOpacity(layer.id, parseFloat(e.target.value))}
                  className="flex-1 accent-[#A78BFA] h-1 bg-[#080F1E] rounded-lg cursor-pointer"
                />
              </div>
            )}

            {layer.enabled &&
              (decision?.isFallbackActive ||
                resolutionInfo?.scaleLimitNotice ||
                isAtAdaptiveFloor) && (
              <div className="mt-2.5 px-2.5 py-2 rounded-lg bg-[#F5B942]/10 border border-[#F5B942]/35 text-[10px] text-[#F5B942] leading-snug space-y-0.5 font-mono tabular-nums">
                <p>
                  {decision?.visibilityState === 'hidden_by_scale'
                    ? language === 'pt-BR'
                      ? `Selecionada · Oculta abaixo de ${Math.round((decision.minDisplayAltitudeMeters || 0) / 1000)} km (retorna ao afastar)`
                      : `Selected · Hidden below ${Math.round((decision.minDisplayAltitudeMeters || 0) / 1000)} km (restores on zoom out)`
                    : isAtAdaptiveFloor
                    ? language === 'pt-BR'
                      ? `Altitude mínima segura ativa: >= ${Math.round(safeAltMeters / 1000)} km (~${policy?.nativeResolutionMeters} m/px)`
                      : `Active safe altitude floor: >= ${Math.round(safeAltMeters / 1000)} km (~${policy?.nativeResolutionMeters} m/px)`
                    : decision?.fallbackReason || resolutionInfo?.scaleLimitNotice}
                </p>
                {resolutionInfo?.alternativeSourceNote && (
                  <p className="text-[10px] text-[#DCE6F2]/80 font-sans">{resolutionInfo.alternativeSourceNote}</p>
                )}
              </div>
            )}

            {/* Attribution & native resolution footer */}
            <div className="mt-2.5 pt-2 border-t border-[#2A3C58]/60 space-y-0.5">
              {resolutionInfo && (
                <div className="text-[10px] text-[#C4B5FD]/90 font-mono tabular-nums truncate">
                  {resolutionInfo.resolutionSummary}
                </div>
              )}
              <div className="text-[10px] text-[#64748B] font-mono truncate">
                {displayAttribution}
              </div>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
};
