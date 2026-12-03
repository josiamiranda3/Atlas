import { NaturalEvent, NaturalEventCategory, NaturalEventsFilter } from '@/types/events';

/**
 * Filters natural events by selected category and optional minimum magnitude.
 */
export function filterNaturalEvents(
  events: NaturalEvent[],
  filter: NaturalEventsFilter
): NaturalEvent[] {
  return events.filter((ev) => {
    if (filter.category !== 'all' && ev.category !== filter.category) return false;
    if (filter.minMagnitude && (ev.magnitude === undefined || ev.magnitude < filter.minMagnitude)) {
      return false;
    }
    return true;
  });
}

/**
 * Returns Tailwind badge styling classes for a natural event category.
 */
export function getEventCategoryBadgeClass(cat: NaturalEventCategory): string {
  switch (cat) {
    case 'earthquakes':
      return 'text-[#F87171] bg-[#F87171]/12 border-[#F87171]/35';
    case 'wildfires':
      return 'text-[#F5B942] bg-[#F5B942]/12 border-[#F5B942]/35';
    case 'severeStorms':
      return 'text-[#60A5FA] bg-[#60A5FA]/12 border-[#60A5FA]/35';
    case 'volcanoes':
      return 'text-[#A78BFA] bg-[#A78BFA]/12 border-[#A78BFA]/35';
    default:
      return 'text-[#DCE6F2] bg-[#1C2C46] border-[#2A3C58]';
  }
}

/**
 * Returns the map marker hex color for a natural event category.
 */
export function getEventMarkerColor(cat: NaturalEventCategory): string {
  switch (cat) {
    case 'earthquakes':
      return '#EF5350';
    case 'wildfires':
      return '#F5A623';
    case 'severeStorms':
      return '#36D6E8';
    default:
      return '#E040FB';
  }
}
