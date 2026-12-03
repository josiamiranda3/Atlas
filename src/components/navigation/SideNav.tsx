import React from 'react';
import {
  Globe2,
  Satellite,
  CloudSun,
  Flame,
  Waves,
  Radio,
  Compass,
  History,
  Ruler,
  BookMarked,
} from 'lucide-react';
import { useExplorerStore, AppModuleId } from '@/stores/explorerStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { translations } from '@/core/config/i18n';

interface NavItem {
  id: AppModuleId;
  label: (t: typeof translations['en']) => string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'explore', label: (t) => t.navigation.planet, icon: Globe2 },
  { id: 'satellite', label: (t) => t.navigation.satellite, icon: Satellite },
  { id: 'weather', label: (t) => t.navigation.weather, icon: CloudSun },
  { id: 'events', label: (t) => t.navigation.events, icon: Flame },
  { id: 'oceans', label: (t) => t.navigation.oceans, icon: Waves },
  { id: 'space', label: (t) => t.navigation.space, icon: Radio },
  { id: 'discover', label: (t) => t.navigation.discover, icon: Compass },
  { id: 'timeline', label: (t) => t.navigation.timeline, icon: History },
  { id: 'measure', label: (t) => t.navigation.measure, icon: Ruler },
  { id: 'journal', label: (t) => t.navigation.journal, icon: BookMarked },
];

export const SideNav: React.FC = () => {
  const activeModule = useExplorerStore((s) => s.activeModule);
  const setActiveModule = useExplorerStore((s) => s.setActiveModule);
  const language = usePreferencesStore((s) => s.language);
  const t = translations[language];

  return (
    <aside className="absolute left-2.5 sm:left-4 top-16 sm:top-[4.25rem] bottom-11 sm:bottom-12 z-20 flex flex-col justify-center pointer-events-none">
      <nav
        aria-label="Atlas Earth Modules"
        className="pointer-events-auto flex flex-col gap-1 sm:gap-1.5 p-1.5 rounded-xl bg-[#101B2D]/94 border border-[#2A3C58] backdrop-blur-md shadow-[0_14px_36px_rgba(3,7,18,0.55)] max-h-full overflow-y-auto sm:overflow-visible"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          const label = item.label(t);

          return (
            <button
              key={item.id}
              onClick={() => setActiveModule(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative group flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg border transition-colors duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
                isActive
                  ? 'bg-[#1C2C46] text-[#A78BFA] border-[#A78BFA]/55 shadow-sm'
                  : 'text-[#94A3B8] border-transparent hover:text-[#DCE6F2] hover:bg-[#152238]'
              }`}
              title={label}
            >
              <Icon className="w-4 h-4 transition-transform duration-150 group-hover:scale-105" />

              {/* Violet Active Indicator Rail */}
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[2.5px] h-5 bg-[#A78BFA] rounded-r-full" />
              )}

              {/* Clean Deep Space Tooltip */}
              <span className="hidden sm:block absolute left-full ml-3 px-2.5 py-1 rounded-md bg-[#080F1E] border border-[#2A3C58] text-[11px] font-medium text-[#DCE6F2] whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-150 shadow-xl z-50">
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
};
