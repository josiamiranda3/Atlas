import React from 'react';
import { Search, Layers, Settings, Navigation2 } from 'lucide-react';
import { useExplorerStore } from '@/stores/explorerStore';
import { useLocationStore } from '@/stores/locationStore';
import { useLayersStore } from '@/stores/layersStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { translations } from '@/core/config/i18n';

interface TopNavBarProps {
  onOpenSettings: () => void;
}

export const TopNavBar: React.FC<TopNavBarProps> = ({ onOpenSettings }) => {
  const resetGlobalView = useExplorerStore((s) => s.resetGlobalView);
  const setIsSearchModalOpen = useLocationStore((s) => s.setIsSearchModalOpen);
  const setIsQuickFlyOpen = useLocationStore((s) => s.setIsQuickFlyOpen);
  const isLayerDrawerOpen = useLayersStore((s) => s.isLayerDrawerOpen);
  const setIsLayerDrawerOpen = useLayersStore((s) => s.setIsLayerDrawerOpen);
  const language = usePreferencesStore((s) => s.language);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);

  const t = translations[language];

  return (
    <header className="absolute top-0 left-0 right-0 z-30 h-14 px-2 sm:px-4 flex items-center justify-between gap-1 sm:gap-4 bg-gradient-to-b from-[#080F1E]/90 via-[#080F1E]/45 to-transparent pointer-events-none">
      {/* Typographic Brand Identity (No globe icon lockup) */}
      <div className="flex items-center gap-3 shrink-0 pointer-events-auto">
        <button
          onClick={resetGlobalView}
          className="flex flex-col text-left px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#101B2D]/90 hover:bg-[#152238] border border-[#2A3C58] hover:border-[#A78BFA]/55 backdrop-blur-md transition-colors duration-150 group shadow-[0_8px_22px_rgba(3,7,18,0.42)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
          title={t.modules.planetExplorer.resetCamera}
        >
          <span className="text-[11px] sm:text-[13px] font-bold tracking-[0.16em] font-space text-[#DCE6F2] group-hover:text-[#C4B5FD] transition-colors duration-150 whitespace-nowrap leading-tight">
            ATLAS EARTH
          </span>
          <span className="text-[8.5px] text-[#94A3B8] font-space font-medium tracking-[0.22em] hidden sm:inline whitespace-nowrap leading-tight mt-0.5">
            PLANETARY OBSERVATORY
          </span>
        </button>
        <div className="hidden lg:block h-5 w-px bg-[#2A3C58]" aria-hidden="true" />
      </div>

      {/* Central Quick Search & Destinations Bar */}
      <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 min-w-0">
        <button
          onClick={() => setIsSearchModalOpen(true)}
          aria-label={t.navigation.search}
          title={t.common.searchPlaceholder}
          className="flex items-center gap-2 sm:gap-2.5 p-2 sm:px-3.5 sm:py-1.5 rounded-lg bg-[#101B2D]/92 hover:bg-[#152238] border border-[#2A3C58] hover:border-[#A78BFA]/50 backdrop-blur-md text-[#DCE6F2] transition-colors duration-150 shadow-[0_8px_22px_rgba(3,7,18,0.42)] group min-w-0 shrink-0 sm:shrink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
        >
          <Search className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />
          <span className="text-xs text-[#94A3B8] group-hover:text-[#DCE6F2] hidden sm:inline truncate max-w-[210px] lg:max-w-[250px] transition-colors duration-150">
            {t.common.searchPlaceholder}
          </span>
          <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono text-[#94A3B8] bg-[#080F1E]/85 rounded border border-[#2A3C58] shrink-0">
            ⌘K
          </kbd>
        </button>

        {/* Quick Destinations Fly-To */}
        <button
          onClick={() => setIsQuickFlyOpen(true)}
          className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-lg bg-[#101B2D]/92 hover:bg-[#152238] border border-[#2A3C58] hover:border-[#A78BFA]/50 backdrop-blur-md text-xs font-medium text-[#DCE6F2] hover:text-[#C4B5FD] transition-colors duration-150 shadow-[0_8px_22px_rgba(3,7,18,0.42)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
          title={t.navigation.quickFly}
        >
          <Navigation2 className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />
          <span className="hidden md:inline">{t.navigation.quickFly}</span>
        </button>
      </div>

      {/* Right Controls: Layers, Language Switcher, Settings */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0 pointer-events-auto">
        {/* Layer Manager Button */}
        <button
          onClick={() => setIsLayerDrawerOpen(!isLayerDrawerOpen)}
          aria-pressed={isLayerDrawerOpen}
          className={`flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-lg text-xs font-medium border backdrop-blur-md transition-colors duration-150 shadow-[0_8px_22px_rgba(3,7,18,0.42)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
            isLayerDrawerOpen
              ? 'bg-[#1C2C46] border-[#A78BFA]/65 text-[#C4B5FD]'
              : 'bg-[#101B2D]/92 hover:bg-[#152238] border-[#2A3C58] hover:border-[#A78BFA]/45 text-[#DCE6F2]'
          }`}
          title={t.navigation.layers}
        >
          <Layers className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />
          <span className="hidden sm:inline">{t.navigation.layers}</span>
        </button>

        {/* Language Selector */}
        <div className="flex items-center bg-[#101B2D]/92 border border-[#2A3C58] rounded-lg p-0.5 backdrop-blur-md shadow-[0_8px_22px_rgba(3,7,18,0.42)] shrink-0">
          <button
            onClick={() => setLanguage('pt-BR')}
            aria-pressed={language === 'pt-BR'}
            className={`px-1.5 sm:px-2 py-1 text-[10px] sm:text-[11px] font-mono font-medium rounded-md transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
              language === 'pt-BR'
                ? 'bg-[#1C2C46] text-[#C4B5FD] border border-[#A78BFA]/45'
                : 'text-[#94A3B8] hover:text-[#DCE6F2] border border-transparent'
            }`}
            title="Português (Brasil)"
          >
            PT
          </button>
          <button
            onClick={() => setLanguage('en')}
            aria-pressed={language === 'en'}
            className={`px-1.5 sm:px-2 py-1 text-[10px] sm:text-[11px] font-mono font-medium rounded-md transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
              language === 'en'
                ? 'bg-[#1C2C46] text-[#C4B5FD] border border-[#A78BFA]/45'
                : 'text-[#94A3B8] hover:text-[#DCE6F2] border border-transparent'
            }`}
            title="English"
          >
            EN
          </button>
        </div>

        {/* Settings button */}
        <button
          onClick={onOpenSettings}
          aria-label={t.navigation.settings}
          className="p-2 rounded-lg bg-[#101B2D]/92 hover:bg-[#152238] border border-[#2A3C58] hover:border-[#A78BFA]/50 backdrop-blur-md text-[#94A3B8] hover:text-[#C4B5FD] transition-colors duration-150 shadow-[0_8px_22px_rgba(3,7,18,0.42)] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
          title={t.navigation.settings}
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
