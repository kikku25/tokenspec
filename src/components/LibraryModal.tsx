import { useRef, useState } from 'react';
import { X, Save, Trash2, Download, Upload, FolderOpen } from 'lucide-react';
import type { DesignSystemState, SavedSystemEntry } from '../types/tokens';
import { exportLibraryPack, importLibraryPack } from '../lib/storage';
import { downloadTextFile } from '../lib/clipboard';
import { sanitizeSystemName } from '../lib/sanitize';
import { useModalFocus } from '../hooks/useModalFocus';

interface LibraryModalProps {
  isOpen: boolean;
  current: DesignSystemState;
  entries: readonly SavedSystemEntry[];
  onClose: () => void;
  onSaveCurrent: () => void;
  onLoadEntry: (entry: SavedSystemEntry) => void;
  onDeleteEntry: (id: string) => void;
  onImportStates: (states: DesignSystemState[]) => boolean;
  onNotify: (text: string, tone?: 'neutral' | 'success' | 'warning') => void;
}

export function LibraryModal({
  isOpen,
  current,
  entries,
  onClose,
  onSaveCurrent,
  onLoadEntry,
  onDeleteEntry,
  onImportStates,
  onNotify,
}: LibraryModalProps) {
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  useModalFocus(isOpen, modalRef);

  if (!isOpen) return null;

  const handleExportPack = () => {
    const json = exportLibraryPack(entries.length > 0 ? entries : [{ id: 'current', savedAt: new Date().toISOString(), state: current }]);
    downloadTextFile('tokenspec-pack.json', json, 'application/json');
    onNotify('Downloaded tokenspec-pack.json', 'success');
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 128_000) {
      setError('Pack file exceeds 128 KB limit.');
      return;
    }
    try {
      const text = await file.text();
      const res = importLibraryPack(text);
      if (res.error) {
        setError(res.error);
        return;
      }
      setError(null);
      if (onImportStates(res.states)) {
        onNotify(`Imported ${res.states.length} system(s) into library`, 'success');
      }
    } catch {
      setError('Unable to read pack file.');
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="lib-modal-title" onClick={onClose}>
      <div ref={modalRef} className="studio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="lib-modal-title" className="modal-title">Saved Systems Library</h2>
          <button type="button" className="studio-icon-btn" onClick={onClose} aria-label="Close library">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">
          <p className="modal-hint">
            Stored locally in your browser (no account, max 25 systems). Export a JSON pack to version in git or share with teammates.
          </p>

          <div className="lib-actions">
            <button type="button" className="studio-btn studio-btn-primary" onClick={onSaveCurrent}>
              <Save size={14} aria-hidden="true" />
              <span>Save “{sanitizeSystemName(current.name)}”</span>
            </button>
            <button type="button" className="studio-btn studio-btn-secondary" onClick={handleExportPack}>
              <Download size={14} aria-hidden="true" />
              <span>Export Pack</span>
            </button>
            <button type="button" className="studio-btn studio-btn-secondary" onClick={() => fileRef.current?.click()}>
              <Upload size={14} aria-hidden="true" />
              <span>Import Pack</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              hidden
              onChange={(e) => {
                void handleImportFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>

          {error && <div className="modal-error" role="alert">{error}</div>}

          {entries.length === 0 ? (
            <div className="lib-empty">No saved systems yet. Click Save above to snapshot your current design system.</div>
          ) : (
            <ul className="lib-list">
              {entries.map((entry) => {
                const p = entry.state.palettes[entry.state.mode];
                return (
                  <li key={entry.id} className="lib-item">
                    <div className="preset-swatches lib-swatches" aria-hidden="true">
                      <span style={{ backgroundColor: p.bg }} />
                      <span style={{ backgroundColor: p.surface }} />
                      <span style={{ backgroundColor: p.text }} />
                      <span style={{ backgroundColor: p.primary }} />
                      <span style={{ backgroundColor: p.accent }} />
                    </div>
                    <div className="lib-meta">
                      <strong>{sanitizeSystemName(entry.state.name)}</strong>
                      <span>{entry.state.mode} · r={entry.state.shape.radius.md}px · {Number.isNaN(Date.parse(entry.savedAt)) ? 'Saved' : new Date(entry.savedAt).toLocaleDateString()}</span>
                    </div>
                    <button type="button" className="studio-btn studio-btn-secondary" onClick={() => { onLoadEntry(entry); onClose(); }}>
                      <FolderOpen size={13} aria-hidden="true" />
                      <span>Load</span>
                    </button>
                    <button type="button" className="studio-icon-btn" aria-label={`Delete ${entry.state.name}`} onClick={() => onDeleteEntry(entry.id)}>
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
