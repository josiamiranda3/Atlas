import { JournalBookmark } from '@/types/journal';

/**
 * Parses a comma-separated tag input string, falling back to ['field-study'] if empty.
 */
export function parseJournalTags(tagInput: string): string[] {
  const tags = tagInput
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  return tags.length > 0 ? tags : ['field-study'];
}

/**
 * Filters bookmarks by title, notes, or tags.
 */
export function filterJournalBookmarks(
  bookmarks: JournalBookmark[],
  searchFilter: string
): JournalBookmark[] {
  if (!searchFilter.trim()) return bookmarks;
  const q = searchFilter.toLowerCase();
  return bookmarks.filter(
    (bm) =>
      bm.title.toLowerCase().includes(q) ||
      bm.notes.toLowerCase().includes(q) ||
      bm.tags.some((tg) => tg.toLowerCase().includes(q))
  );
}

/**
 * Triggers a JSON download for the serialized journal payload.
 */
export function triggerJournalJsonDownload(jsonStr: string): void {
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `atlas_earth_journal_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
