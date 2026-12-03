import React from 'react';

interface JournalEntryFormProps {
  latitude: number;
  longitude: number;
  title: string;
  onTitleChange: (val: string) => void;
  notes: string;
  onNotesChange: (val: string) => void;
  tagInput: string;
  onTagInputChange: (val: string) => void;
  titlePlaceholder: string;
  notesPlaceholder: string;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

export const JournalEntryForm: React.FC<JournalEntryFormProps> = ({
  latitude,
  longitude,
  title,
  onTitleChange,
  notes,
  onNotesChange,
  tagInput,
  onTagInputChange,
  titlePlaceholder,
  notesPlaceholder,
  onSubmit,
  onCancel,
}) => {
  return (
    <form onSubmit={onSubmit} className="p-3.5 rounded-xl bg-[#152238]/85 border border-[#F5B942]/35 space-y-3">
      <div className="text-[11px] font-mono tabular-nums text-[#C4B5FD] flex items-center justify-between">
        <span>CAPTURING CURRENT VIEW:</span>
        <span>
          {latitude.toFixed(2)}°, {longitude.toFixed(2)}°
        </span>
      </div>

      <input
        type="text"
        required
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        placeholder={titlePlaceholder}
        className="w-full px-3 py-1.5 text-xs rounded-lg atlas-input"
      />

      <textarea
        rows={3}
        value={notes}
        onChange={(e) => onNotesChange(e.target.value)}
        placeholder={notesPlaceholder}
        className="w-full px-3 py-1.5 text-xs rounded-lg atlas-input"
      />

      <input
        type="text"
        value={tagInput}
        onChange={(e) => onTagInputChange(e.target.value)}
        placeholder="Tags (comma separated, e.g. glacier, expedition)..."
        className="w-full px-3 py-1.5 text-xs rounded-lg atlas-input"
      />

      <div className="flex items-center gap-2 pt-1">
        <button
          type="submit"
          className="flex-1 py-1.5 rounded-lg atlas-btn-primary text-xs"
        >
          Save Entry
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="py-1.5 px-3 rounded-lg atlas-btn-secondary text-xs text-[#94A3B8] hover:text-[#DCE6F2]"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};
