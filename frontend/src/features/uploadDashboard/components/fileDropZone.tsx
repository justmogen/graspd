import { memo, useState, type DragEvent } from 'react';
import { ACCEPTED_EXTENSIONS, MAX_FILE_SIZE_MB } from '../types/upload-contracts';

interface FileDropzoneProps {
  onFileSelect: (file: File | null) => void;
  selectedFile: File | null;
}

function FileDropzoneComponent({ onFileSelect, selectedFile }: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [sizeError, setSizeError] = useState<string | null>(null);

  const handleFile = (file: File) => {
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setSizeError(`File exceeds ${MAX_FILE_SIZE_MB} MB limit.`);
      return;
    }
    setSizeError(null);
    onFileSelect(file);
  };

  const suppressDefault = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: DragEvent) => {
    suppressDefault(e);
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const zoneClass = [
    'border-2 border-dashed rounded-xl p-12 flex flex-col items-center text-center transition-all cursor-pointer',
    isDragging
      ? 'border-primary bg-primary-muted'
      : 'border-border bg-sunken hover:border-primary/50',
    selectedFile ? 'border-accent-green bg-accent-green-muted' : '',
  ].join(' ');

  return (
    <div>
      <label
        htmlFor="file-upload-input"
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={suppressDefault}
        onDrop={handleDrop}
        className={zoneClass}
      >
        <input
          id="file-upload-input"
          type="file"
          accept={ACCEPTED_EXTENSIONS}
          title="Upload curriculum file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
          className="sr-only"
        />

        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 transition-colors
          ${selectedFile ? 'bg-accent-green-muted text-accent-green' : 'bg-primary-muted text-primary'}`}
        >
          <span className="material-symbols-outlined text-3xl">
            {selectedFile ? 'check_circle' : 'cloud_upload'}
          </span>
        </div>

        <h3 className="text-base font-semibold text-foreground">
          {selectedFile ? 'Document ready' : 'Drop curriculum file here'}
        </h3>
        <p className="text-sm text-muted mt-1">PDF only · Max {MAX_FILE_SIZE_MB} MB</p>

        {selectedFile && (
          <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 bg-surface border border-border rounded-full shadow-sm">
            <span className="material-symbols-outlined text-primary text-sm">description</span>
            <span className="text-xs font-mono font-medium truncate max-w-48">
              {selectedFile.name}
            </span>
          </div>
        )}
      </label>

      {/* Remove button lives outside the label to avoid nesting interactive elements */}
      {selectedFile && (
        <div className="mt-2 flex justify-center">
          <button
            type="button"
            aria-label="Remove selected file"
            onClick={() => {
              onFileSelect(null);
              setSizeError(null);
            }}
            className="text-xs text-muted hover:text-error transition-colors flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">close</span>
            Remove file
          </button>
        </div>
      )}

      {sizeError && (
        <p className="mt-2 text-xs text-error flex items-center gap-1">
          <span className="material-symbols-outlined text-sm">error</span>
          {sizeError}
        </p>
      )}
    </div>
  );
}

export const FileDropzone = memo(FileDropzoneComponent);
