import React from 'react';
import { X, Settings, Monitor, Globe, Ruler, Eye, Info } from 'lucide-react';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { translations } from '@/core/config/i18n';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const {
    language,
    setLanguage,
    graphicsQuality,
    setGraphicsQuality,
    showAtmosphere,
    setShowAtmosphere,
    showStarfield,
    setShowStarfield,
    showCoordinatesHUD,
    setShowCoordinatesHUD,
    measurementUnit,
    setMeasurementUnit,
  } = usePreferencesStore();

  const t = translations[language];

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Platform Preferences & Settings"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#080F1E]/78 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-xl bg-[#101B2D] border border-[#2A3C58] shadow-2xl shadow-black/65 overflow-hidden flex flex-col">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#A78BFA]/55 to-transparent shrink-0" />
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#152238]/85 border-b border-[#2A3C58]">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-[#A78BFA]/12 border border-[#A78BFA]/35 flex items-center justify-center shrink-0">
              <Settings className="w-3.5 h-3.5 text-[#A78BFA]" />
            </div>
            <h3 className="text-xs font-bold font-space text-[#DCE6F2] uppercase tracking-[0.14em]">
              {t.navigation.settings}
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#DCE6F2] hover:bg-[#1C2C46] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Settings Body */}
        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Language selection */}
          <div>
            <div className="flex items-center gap-2 text-xs font-space font-semibold text-[#DCE6F2] mb-2">
              <Globe className="w-3.5 h-3.5 text-[#A78BFA]" />
              <span>{t.common.language}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setLanguage('pt-BR')}
                aria-pressed={language === 'pt-BR'}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
                  language === 'pt-BR'
                    ? 'bg-[#A78BFA]/16 border-[#A78BFA] text-[#C4B5FD]'
                    : 'bg-[#1C2C46]/55 border-[#2A3C58] text-[#94A3B8] hover:text-[#DCE6F2]'
                }`}
              >
                Português (Brasil)
              </button>
              <button
                onClick={() => setLanguage('en')}
                aria-pressed={language === 'en'}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
                  language === 'en'
                    ? 'bg-[#A78BFA]/16 border-[#A78BFA] text-[#C4B5FD]'
                    : 'bg-[#1C2C46]/55 border-[#2A3C58] text-[#94A3B8] hover:text-[#DCE6F2]'
                }`}
              >
                English (US)
              </button>
            </div>
          </div>

          {/* Graphics Quality */}
          <div>
            <div className="flex items-center gap-2 text-xs font-space font-semibold text-[#DCE6F2] mb-2">
              <Monitor className="w-3.5 h-3.5 text-[#A78BFA]" />
              <span>{t.common.performance}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { id: 'high', label: t.common.highQuality },
                { id: 'balanced', label: t.common.balanced },
                { id: 'powerSaver', label: t.common.powerSaver },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setGraphicsQuality(opt.id as 'high' | 'balanced' | 'powerSaver')}
                  aria-pressed={graphicsQuality === opt.id}
                  className={`py-2 px-1.5 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
                    graphicsQuality === opt.id
                      ? 'bg-[#A78BFA]/16 border-[#A78BFA] text-[#C4B5FD]'
                      : 'bg-[#1C2C46]/55 border-[#2A3C58] text-[#94A3B8] hover:text-[#DCE6F2]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Units */}
          <div>
            <div className="flex items-center gap-2 text-xs font-space font-semibold text-[#DCE6F2] mb-2">
              <Ruler className="w-3.5 h-3.5 text-[#A78BFA]" />
              <span>{t.common.units}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setMeasurementUnit('metric')}
                aria-pressed={measurementUnit === 'metric'}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
                  measurementUnit === 'metric'
                    ? 'bg-[#A78BFA]/16 border-[#A78BFA] text-[#C4B5FD]'
                    : 'bg-[#1C2C46]/55 border-[#2A3C58] text-[#94A3B8] hover:text-[#DCE6F2]'
                }`}
              >
                {t.common.metric}
              </button>
              <button
                onClick={() => setMeasurementUnit('imperial')}
                aria-pressed={measurementUnit === 'imperial'}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
                  measurementUnit === 'imperial'
                    ? 'bg-[#A78BFA]/16 border-[#A78BFA] text-[#C4B5FD]'
                    : 'bg-[#1C2C46]/55 border-[#2A3C58] text-[#94A3B8] hover:text-[#DCE6F2]'
                }`}
              >
                {t.common.imperial}
              </button>
            </div>
          </div>

          {/* Display toggles */}
          <div className="space-y-2 pt-3 border-t border-[#2A3C58]">
            <div className="flex items-center gap-2 text-xs font-space font-semibold text-[#DCE6F2] mb-2">
              <Eye className="w-3.5 h-3.5 text-[#A78BFA]" />
              <span>HUD & Visual Effects</span>
            </div>

            <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#1C2C46]/50 border border-[#2A3C58] text-xs text-[#DCE6F2] cursor-pointer hover:border-[#A78BFA]/40 transition-colors">
              <span>{t.modules.planetExplorer.showAtmosphere}</span>
              <input
                type="checkbox"
                checked={showAtmosphere}
                onChange={(e) => setShowAtmosphere(e.target.checked)}
                className="accent-[#A78BFA]"
              />
            </label>

            <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#1C2C46]/50 border border-[#2A3C58] text-xs text-[#DCE6F2] cursor-pointer hover:border-[#A78BFA]/40 transition-colors">
              <span>{t.modules.planetExplorer.showStars}</span>
              <input
                type="checkbox"
                checked={showStarfield}
                onChange={(e) => setShowStarfield(e.target.checked)}
                className="accent-[#A78BFA]"
              />
            </label>

            <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#1C2C46]/50 border border-[#2A3C58] text-xs text-[#DCE6F2] cursor-pointer hover:border-[#A78BFA]/40 transition-colors">
              <span>Geospatial Telemetry HUD</span>
              <input
                type="checkbox"
                checked={showCoordinatesHUD}
                onChange={(e) => setShowCoordinatesHUD(e.target.checked)}
                className="accent-[#A78BFA]"
              />
            </label>
          </div>

          {/* Scientific Provenance footer */}
          <div className="p-3.5 rounded-xl bg-[#080F1E]/75 border border-[#2A3C58] text-[11px] text-[#94A3B8] space-y-1">
            <div className="flex items-center gap-1.5 text-[#DCE6F2] font-semibold">
              <Info className="w-3.5 h-3.5 text-[#A78BFA]" />
              <span>Real Scientific Integrations</span>
            </div>
            <p>• NASA Global Imagery Browse Services (GIBS WMTS)</p>
            <p>• USGS Earthquake Hazards Real-Time Feeds</p>
            <p>• NASA Earth Observatory Natural Event Tracker (EONET v3)</p>
            <p>• Open-Meteo High-Resolution Numerical Weather Models</p>
            <p>• NORAD / WTIA Real-Time Orbital Tracking</p>
          </div>
        </div>
      </div>
    </div>
  );
};
