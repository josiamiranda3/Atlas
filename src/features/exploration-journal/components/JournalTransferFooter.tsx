import React from 'react';
import { Download, Upload } from 'lucide-react';

interface JournalTransferFooterProps {
  hasBookmarks: boolean;
  exportLabel: string;
  importLabel: string;
  importStatus: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onExport: () => void;
  onImportFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const JournalTransferFooter: React.FC<JournalTransferFooterProps> = ({
  hasBookmarks,
  exportLabel,
  importLabel,
  importStatus,
  fileInputRef,
  onExport,
  onImportFile,
}) => {
  return (
    <>
      <div className="pt-2.5 border-t border-[#2A3C58] flex items-center gap-2">
        <button
          onClick={onExport}
          disabled={!hasBookmarks}
          className="flex-1 py-1.5 px-2 rounded-lg atlas-btn-secondary text-xs hover:text-[#F5B942] flex items-center justify-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          {exportLabel}
        </button>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex-1 py-1.5 px-2 rounded-lg atlas-btn-secondary text-xs hover:text-[#F5B942] flex items-center justify-center gap-1.5"
        >
          <Upload className="w-3.5 h-3.5" />
          {importLabel}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={onImportFile}
          className="hidden"
        />
      </div>

      {importStatus && (
        <div className="text-[10px] font-mono text-center text-[#34D399]">
          {importStatus}
        </div>
      )}
    </>
  );
};
