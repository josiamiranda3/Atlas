import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useJournalStore } from '@/stores/journalStore';
import { useExplorerStore } from '@/stores/explorerStore';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { JournalBookmark } from '@/types/journal';
import {
  filterJournalBookmarks,
  parseJournalTags,
  triggerJournalJsonDownload,
} from '../utils/journalUtils';

export function useExplorationJournal() {
  const bookmarks = useJournalStore((s) => s.bookmarks);
  const loadBookmarks = useJournalStore((s) => s.loadBookmarks);
  const addBookmark = useJournalStore((s) => s.addBookmark);
  const deleteBookmark = useJournalStore((s) => s.deleteBookmark);
  const exportJournalAsJson = useJournalStore((s) => s.exportJournalAsJson);
  const importJournalFromJson = useJournalStore((s) => s.importJournalFromJson);

  const [isAdding, setIsAdding] = useState(false);
  const liveCamera = useExplorerStore((s) => (isAdding ? s.camera : null));
  const camera = liveCamera ?? useExplorerStore.getState().camera;
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadBookmarks();
  }, [loadBookmarks]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) {
        clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  const showTransientStatus = (msg: string) => {
    setImportStatus(msg);
    if (statusTimerRef.current) {
      clearTimeout(statusTimerRef.current);
    }
    statusTimerRef.current = setTimeout(() => setImportStatus(null), 3000);
  };

  const handleSaveCurrentView = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const currentCamera = useExplorerStore.getState().camera;
    await addBookmark({
      title: title.trim(),
      notes: notes.trim(),
      tags: parseJournalTags(tagInput),
      category: 'observation',
      coordinates: {
        latitude: currentCamera.latitude,
        longitude: currentCamera.longitude,
        altitude: currentCamera.altitude,
      },
      cameraState: currentCamera,
    });

    setTitle('');
    setNotes('');
    setTagInput('');
    setIsAdding(false);
  };

  const handleFlyToBookmark = (bm: JournalBookmark) => {
    CameraNavigationService.flyToExactLocation({
      id: `saved_${bm.id}`,
      name: bm.title,
      latitude: bm.coordinates.latitude,
      longitude: bm.coordinates.longitude,
      altitude: bm.cameraState?.altitude || 12000,
      pitch: bm.cameraState?.pitch || -60,
      heading: bm.cameraState?.heading || 0,
      category: 'saved_location',
      color: '#56D6A0',
    });
  };

  const handleExport = () => {
    const jsonStr = exportJournalAsJson();
    triggerJournalJsonDownload(jsonStr);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const count = await importJournalFromJson(text);
      showTransientStatus(`Successfully imported ${count} entries.`);
    } catch {
      showTransientStatus('Error importing JSON file.');
    }
  };

  const filteredBookmarks = useMemo(
    () => filterJournalBookmarks(bookmarks, searchFilter),
    [bookmarks, searchFilter]
  );

  return {
    bookmarks,
    filteredBookmarks,
    camera,
    isAdding,
    setIsAdding,
    title,
    setTitle,
    notes,
    setNotes,
    tagInput,
    setTagInput,
    searchFilter,
    setSearchFilter,
    importStatus,
    fileInputRef,
    deleteBookmark,
    handleSaveCurrentView,
    handleFlyToBookmark,
    handleExport,
    handleImportFile,
  };
}
