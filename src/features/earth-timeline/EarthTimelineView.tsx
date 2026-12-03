import React, { useState } from 'react';
import { History, Calendar, Navigation, Info, ArrowRight } from 'lucide-react';
import { useExplorerStore } from '@/stores/explorerStore';
import { useLayersStore } from '@/stores/layersStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { TIMELINE_MILESTONES, TimelineMilestone } from '@/data-access/nasa/gibsAdapter';
import { translations } from '@/core/config/i18n';
import { getResolvedTrueColorSensorInfo } from '@/geo-engine/imagery/gibsImageryService';

export const EarthTimelineView: React.FC = () => {
  const flyTo = useExplorerStore((s) => s.flyTo);
  const selectedDate = useLayersStore((s) => s.selectedDate);
  const setSelectedDate = useLayersStore((s) => s.setSelectedDate);
  const setLayerEnabled = useLayersStore((s) => s.setLayerEnabled);
  const language = usePreferencesStore((s) => s.language);
  const t = translations[language];

  const [activeMilestone, setActiveMilestone] = useState<TimelineMilestone>(TIMELINE_MILESTONES[0]);

  const handleSelectMilestone = (milestone: TimelineMilestone) => {
    setActiveMilestone(milestone);
    flyTo(milestone.latitude, milestone.longitude, milestone.altitude, 0, -65, 2.2);
    // Ensure NASA GIBS TrueColor layer is enabled for satellite comparison
    setLayerEnabled('nasa-gibs-modis-truecolor', true);
  };

  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
    // Ensure GIBS layer is enabled to display the selected date imagery
    setLayerEnabled('nasa-gibs-modis-truecolor', true);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h3 className="text-[11px] font-bold font-space text-[#A78BFA] uppercase tracking-[0.12em] flex items-center gap-2">
          <History className="w-4 h-4 text-[#A78BFA]" />
          {t.modules.earthTimeline.title}
        </h3>
        <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
          {t.modules.earthTimeline.desc}
        </p>
      </div>

      {/* Milestone case studies */}
      <div className="space-y-1.5">
        <span className="atlas-section-label block">
          {t.modules.earthTimeline.comparePeriods}
        </span>

        {TIMELINE_MILESTONES.map((m) => (
          <button
            key={m.id}
            onClick={() => handleSelectMilestone(m)}
            aria-pressed={activeMilestone.id === m.id}
            className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
              activeMilestone.id === m.id
                ? 'bg-[#A78BFA]/15 border-[#A78BFA] text-[#DCE6F2]'
                : 'bg-[#1C2C46]/50 hover:bg-[#1C2C46]/85 border-[#2A3C58] text-[#DCE6F2]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold">{m.title}</h4>
              <Navigation className="w-3 h-3 text-[#A78BFA] shrink-0" />
            </div>
            <p className="text-[10px] text-[#94A3B8] mt-0.5">{m.region}</p>
          </button>
        ))}
      </div>

      {/* Selected Case Study Detail & Date Scrubber */}
      <div className="p-3.5 rounded-xl bg-[#152238]/85 border border-[#A78BFA]/35 space-y-3">
        <div>
          <h4 className="text-xs font-bold font-space text-[#DCE6F2]">{activeMilestone.title}</h4>
          <p className="text-[11px] text-[#94A3B8] mt-1 leading-relaxed">
            {activeMilestone.description}
          </p>
        </div>

        {/* Date Milestones Buttons */}
        <div className="space-y-2 pt-2.5 border-t border-[#2A3C58]">
          <span className="atlas-section-label flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#A78BFA]" />
            NASA GIBS Observation Milestone:
          </span>

          <div className="space-y-1.5">
            {activeMilestone.dates.map((d) => {
              const isDateActive = selectedDate === d.date;
              return (
                <button
                  key={d.date}
                  onClick={() => handleSelectDate(d.date)}
                  aria-pressed={isDateActive}
                  className={`w-full p-2.5 rounded-lg border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60 ${
                    isDateActive
                      ? 'bg-[#A78BFA]/18 border-[#A78BFA] shadow-sm'
                      : 'bg-[#080F1E]/70 hover:bg-[#1C2C46]/70 border-[#2A3C58]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold font-mono tabular-nums text-[#C4B5FD]">
                      Year {d.year} ({d.date})
                    </span>
                    {isDateActive && (
                      <span className="text-[10px] font-mono text-[#34D399] font-bold whitespace-nowrap">
                        ACTIVE LAYER
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-[#94A3B8] mt-0.5 leading-snug">
                    {d.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="text-[10px] text-[#64748B] font-mono">
          Imagery:{' '}
          {
            getResolvedTrueColorSensorInfo(
              'MODIS_Terra_CorrectedReflectance_TrueColor',
              selectedDate
            ).attribution
          }
        </div>
      </div>
    </div>
  );
};
