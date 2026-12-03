import React from 'react';
import { BookMarked, Plus, Search } from 'lucide-react';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { translations } from '@/core/config/i18n';
import { useExplorationJournal } from './hooks/useExplorationJournal';
import { JournalEntryForm } from './components/JournalEntryForm';
import { JournalEntryCard } from './components/JournalEntryCard';
import { JournalTransferFooter } from './components/JournalTransferFooter';

export const ExplorationJournalView: React.FC = () => {
  const { language } = usePreferencesStore();
  const t = translations[language];
  const journalLabels = t.modules.explorationJournal;

  const {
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
  } = useExplorationJournal();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-[11px] font-bold font-space text-[#F5B942] uppercase tracking-[0.12em] flex items-center gap-2">
            <BookMarked className="w-4 h-4 text-[#F5B942]" />
            {journalLabels.title}
          </h3>
          <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
            {journalLabels.desc}
          </p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          aria-expanded={isAdding}
          className="p-1.5 rounded-lg bg-[#F5B942]/15 hover:bg-[#F5B942]/25 text-[#F5B942] border border-[#F5B942]/45 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942]/60"
          title={journalLabels.saveCurrentView}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Add New Entry Form */}
      {isAdding && (
        <JournalEntryForm
          latitude={camera.latitude}
          longitude={camera.longitude}
          title={title}
          onTitleChange={setTitle}
          notes={notes}
          onNotesChange={setNotes}
          tagInput={tagInput}
          onTagInputChange={setTagInput}
          titlePlaceholder={journalLabels.entryTitle}
          notesPlaceholder={journalLabels.entryNotes}
          onSubmit={handleSaveCurrentView}
          onCancel={() => setIsAdding(false)}
        />
      )}

      {/* Search & Filter */}
      {bookmarks.length > 0 && (
        <div className="flex items-center px-3 py-2 rounded-lg bg-[#080F1E]/85 border border-[#2A3C58] text-xs focus-within:border-[#F5B942]/65 transition-colors">
          <Search className="w-3.5 h-3.5 text-[#64748B] mr-2 shrink-0" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search saved journal notes..."
            className="w-full bg-transparent text-xs text-[#DCE6F2] placeholder-[#64748B] focus:outline-none"
          />
        </div>
      )}

      {/* Bookmarks List */}
      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
        {filteredBookmarks.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#080F1E]/60 border border-[#2A3C58] text-center text-xs text-[#94A3B8]">
            {journalLabels.noEntries}
          </div>
        ) : (
          filteredBookmarks.map((bm) => (
            <JournalEntryCard
              key={bm.id}
              bookmark={bm}
              flyToTitle={journalLabels.flyTo}
              deleteTitle={journalLabels.delete}
              onFlyTo={handleFlyToBookmark}
              onDelete={deleteBookmark}
            />
          ))
        )}
      </div>

      {/* JSON Export & Import Tools */}
      <JournalTransferFooter
        hasBookmarks={bookmarks.length > 0}
        exportLabel={journalLabels.exportJson}
        importLabel={journalLabels.importJson}
        importStatus={importStatus}
        fileInputRef={fileInputRef}
        onExport={handleExport}
        onImportFile={handleImportFile}
      />
    </div>
  );
};
