import React from 'react';
import { X } from 'lucide-react';
import { PanelAccent } from '../types/contextualPanel.types';

const ACCENT_CLASSES: Record<PanelAccent, { border: string; topHairline: string }> = {
  cyan: {
    border: 'border-[#A78BFA]/35',
    topHairline: 'via-[#A78BFA]/60',
  },
  rose: {
    border: 'border-[#F87171]/35',
    topHairline: 'via-[#F87171]/60',
  },
  purple: {
    border: 'border-[#A78BFA]/40',
    topHairline: 'via-[#A78BFA]/65',
  },
  emerald: {
    border: 'border-[#34D399]/35',
    topHairline: 'via-[#34D399]/60',
  },
};

export interface PanelShellProps {
  ariaLabel: string;
  accent: PanelAccent;
  icon: React.ReactNode;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  bodyClassName?: string;
}

/**
 * Shared floating observatory container and header for ContextualPanel domain views.
 */
export const PanelShell: React.FC<PanelShellProps> = ({
  ariaLabel,
  accent,
  icon,
  title,
  onClose,
  children,
  bodyClassName = 'p-4 space-y-3.5',
}) => {
  const styles = ACCENT_CLASSES[accent];

  return (
    <div
      role="complementary"
      aria-label={ariaLabel}
      className={`absolute top-16 sm:top-[4.25rem] right-2.5 sm:right-4 z-40 w-[calc(100vw_-_4.75rem)] max-w-[23rem] sm:w-96 rounded-xl bg-[#101B2D]/96 border ${styles.border} backdrop-blur-xl shadow-2xl shadow-black/55 overflow-hidden flex flex-col max-h-[calc(100vh_-_7.5rem)]`}
    >
      <div className={`h-px w-full bg-gradient-to-r from-transparent ${styles.topHairline} to-transparent shrink-0`} />
      <div className="flex items-center justify-between px-4 py-3 bg-[#152238]/85 border-b border-[#2A3C58] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="shrink-0">{icon}</span>
          <h3 className="text-[11px] font-bold font-space text-[#DCE6F2] uppercase tracking-[0.12em] truncate">
            {title}
          </h3>
        </div>
        <button
          onClick={onClose}
          aria-label="Close panel"
          className="p-1 rounded-lg text-[#94A3B8] hover:text-[#DCE6F2] hover:bg-[#1C2C46] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className={`${bodyClassName} overflow-y-auto`}>{children}</div>
    </div>
  );
};
