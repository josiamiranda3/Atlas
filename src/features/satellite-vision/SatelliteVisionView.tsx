import React from 'react';
import { Satellite, Calendar, Eye, CheckCircle2, Sliders, ExternalLink } from 'lucide-react';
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

export const SatelliteVisionView: React.FC = () => {
  const {
    layers,
    selectedDate,
    setSelectedDate,
    toggleLayer,
    setLayerOpacity,
  } = useLayersStore();
  const cameraAltitude = useExplorerStore((state) => state.camera.altitude);
  const { language } = usePreferencesStore();
  const t = translations[language];

  const gibsLayers = layers.filter((l) => l.provider === 'nasa-gibs');
  const composition = computeScaleAwareImageryComposition({
    layers,
    cameraAltitudeMeters: cameraAltitude,
    selectedDate,
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h3 className="text-xs font-bold font-space text-[#A78BFA] uppercase tracking-[0.12em] flex items-center gap-2">
          <Satellite className="w-4 h-4 text-[#A78BFA]" />
          {t.modules.satelliteVision.title}
        </h3>
        <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
          {t.modules.satelliteVision.desc}
        </p>
      </div>

      {/* Observation Date Selector */}
      <div className="p-3 atlas-card space-y-2">
        <label className="atlas-section-label flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#A78BFA]" />
          {t.modules.satelliteVision.selectDate}
        </label>
        <input
          type="date"
          value={selectedDate}
          max={new Date().toISOString().split('T')[0]}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="w-full px-3 py-1.5 text-xs rounded-lg atlas-input font-mono tabular-nums"
        />
        <p className="text-[10px] text-[#94A3B8]">
          Daily satellite mosaics provided by NASA EOSDIS GIBS WMTS.
        </p>
      </div>

      {/* NASA GIBS Layers List */}
      <div className="space-y-2.5">
        <span className="atlas-section-label block">
          {t.modules.satelliteVision.activeLayers}
        </span>

        {gibsLayers.map((layer) => {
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

          return (
          <div
            key={layer.id}
            className={`p-3 rounded-xl border transition-colors duration-150 ${
              layer.enabled
                ? 'bg-[#1C2C46]/90 border-[#A78BFA]/55'
                : 'bg-[#080F1E]/60 border-[#2A3C58] opacity-85 hover:opacity-100'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <button
                onClick={() => toggleLayer(layer.id)}
                aria-pressed={layer.enabled}
                aria-label={`Toggle ${displayName}`}
                className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
                  layer.enabled
                    ? 'bg-[#A78BFA] text-[#080F1E] font-bold'
                    : 'border border-[#2A3C58] bg-[#101B2D] hover:border-[#A78BFA]/60'
                }`}
              >
                {layer.enabled && <CheckCircle2 className="w-3.5 h-3.5" />}
              </button>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-semibold text-[#DCE6F2] leading-snug">
                  {displayName}
                </h4>
                <p className="text-[11px] text-[#94A3B8] mt-0.5 leading-snug">
                  {displayDescription}
                </p>
                {resolutionInfo && (
                  <p className="text-[10px] text-[#C4B5FD] font-mono tabular-nums mt-1.5">
                    {resolutionInfo.resolutionSummary}
                  </p>
                )}
              </div>
            </div>

            {layer.enabled && (
              <div className="mt-3 pt-2.5 border-t border-[#2A3C58]/80 flex items-center gap-3">
                <span className="text-[10px] text-[#94A3B8] font-mono tabular-nums">
                  {Math.round(layer.opacity * 100)}%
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
          </div>
          );
        })}
      </div>

      {/* Attribution notice */}
      <div className="p-3 atlas-card-inset text-[11px] text-[#94A3B8] space-y-1.5">
        <p className="text-[#DCE6F2] font-medium">{t.modules.satelliteVision.attributionNotice}</p>
        <a
          href="https://nasa-gibs.github.io/gibs-api-docs/"
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1 text-[#A78BFA] hover:text-[#C4B5FD] text-[10px] font-mono transition-colors"
        >
          NASA GIBS API Documentation <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
};
