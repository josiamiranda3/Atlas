import { JournalBookmark } from '@/types/journal';

const DB_NAME = 'atlas_earth_db';
const DB_VERSION = 1;
const STORE_BOOKMARKS = 'bookmarks';
const LOCAL_STORAGE_KEY = 'atlas_earth_bookmarks_backup';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_BOOKMARKS)) {
        db.createObjectStore(STORE_BOOKMARKS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function parseStoredBookmarksFallback(raw: string | null): JournalBookmark[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is JournalBookmark =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as JournalBookmark).id === 'string' &&
        typeof (item as JournalBookmark).title === 'string' &&
        Boolean((item as JournalBookmark).coordinates) &&
        Number.isFinite((item as JournalBookmark).coordinates.latitude) &&
        Number.isFinite((item as JournalBookmark).coordinates.longitude)
    );
  } catch {
    return [];
  }
}

export async function getStoredBookmarks(): Promise<JournalBookmark[]> {
  try {
    const db = await openDatabase();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_BOOKMARKS, 'readonly');
      const store = tx.objectStore(STORE_BOOKMARKS);
      const request = store.getAll();

      request.onsuccess = () => {
        const results = request.result as JournalBookmark[];
        if (Array.isArray(results) && results.length > 0) {
          resolve(results);
        } else {
          // Fallback to local storage if empty
          const fallback = localStorage.getItem(LOCAL_STORAGE_KEY);
          resolve(parseStoredBookmarksFallback(fallback));
        }
      };

      request.onerror = () => {
        const fallback = localStorage.getItem(LOCAL_STORAGE_KEY);
        resolve(parseStoredBookmarksFallback(fallback));
      };
    });
  } catch (err) {
    console.warn('Using LocalStorage fallback for journal entries', err);
    try {
      const fallback = localStorage.getItem(LOCAL_STORAGE_KEY);
      return parseStoredBookmarksFallback(fallback);
    } catch {
      return [];
    }
  }
}

export async function saveStoredBookmark(bookmark: JournalBookmark): Promise<void> {
  // Sync to localStorage
  try {
    const current = await getStoredBookmarks();
    const existingIndex = current.findIndex((b) => b.id === bookmark.id);
    let updated: JournalBookmark[];
    if (existingIndex >= 0) {
      updated = [...current];
      updated[existingIndex] = bookmark;
    } else {
      updated = [bookmark, ...current];
    }
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn('Failed to sync to LocalStorage', e);
  }

  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BOOKMARKS, 'readwrite');
      const store = tx.objectStore(STORE_BOOKMARKS);
      const request = store.put(bookmark);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (e) {
    console.warn('IndexedDB write failed, persisted to LocalStorage', e);
  }
}

export async function deleteStoredBookmark(id: string): Promise<void> {
  try {
    const current = await getStoredBookmarks();
    const updated = current.filter((b) => b.id !== id);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn('Failed to delete from LocalStorage', e);
  }

  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BOOKMARKS, 'readwrite');
      const store = tx.objectStore(STORE_BOOKMARKS);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (e) {
    console.warn('IndexedDB delete failed', e);
  }
}
