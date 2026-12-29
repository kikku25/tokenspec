import { type RefObject } from 'react';
import {
  Sun,
  Moon,
  Undo2,
  Redo2,
  RotateCcw,
  Share2,
  Code2,
} from 'lucide-react';
import type { ThemeMode } from '../types/tokens';

interface TopBarProps {
  name: string;
  mode: ThemeMode;
  canUndo: boolean;
  canRedo: boolean;
  exportOpen: boolean;
  exportBtnRef: RefObject<HTMLButtonElement | null>;
  onNameChange: (raw: string) => void;
  onModeChange: (mode: ThemeMode) => void;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onShare: () => void;
  onToggleExport: () => void;
}

export function TopBar({
  name,
  mode,
  canUndo,
  canRedo,
  exportOpen,
  exportBtnRef,
  onNameChange,
  onModeChange,
  onUndo,
  onRedo,
  onReset,
  onShare,
  onToggleExport,
}: TopBarProps) {
  return (
    <header className="studio-topbar">
      <div className="topbar-left">
        <div className="brand-mark" aria-hidden="true">
          <span className="brand-dot-a" />
          <span className="brand-dot-b" />
          <span className="brand-dot-c" />
          <span className="brand-dot-d" />
        </div>
        <span className="brand-wordmark">TokenSpec</span>
        <span className="topbar-divider" aria-hidden="true" />
        <label htmlFor="system-name-input" className="sr-only">
          Design system name
        </label>
        <input
          id="system-name-input"
          className="system-name-input"
          type="text"
          value={name}
          maxLength={60}
          placeholder="Untitled System"
          onChange={(e) => onNameChange(e.target.value)}
        />
      </div>

      <div className="topbar-actions">
        <div className="mode-toggle" role="group" aria-label="Theme mode">
          <button
            type="button"
            className={`mode-btn ${mode === 'light' ? 'is-active' : ''}`}
            aria-pressed={mode === 'light'}
            onClick={() => onModeChange('light')}
            title="Light mode (Alt+Shift+T)"
          >
            <Sun size={14} aria-hidden="true" />
            <span>Day</span>
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'dark' ? 'is-active' : ''}`}
            aria-pressed={mode === 'dark'}
            onClick={() => onModeChange('dark')}
            title="Dark mode (Alt+Shift+T)"
          >
            <Moon size={14} aria-hidden="true" />
            <span>Night</span>
          </button>
        </div>

        <div className="icon-btn-group">
          <button
            type="button"
            className="studio-icon-btn"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="studio-icon-btn"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
          >
            <Redo2 size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="studio-icon-btn"
            onClick={onReset}
            title="Reset to default preset"
            aria-label="Reset design system"
          >
            <RotateCcw size={15} aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          className="studio-btn studio-btn-secondary hide-xs"
          onClick={onShare}
          title="Copy shareable URL"
        >
          <Share2 size={14} aria-hidden="true" />
          <span>Share</span>
        </button>

        <button
          ref={exportBtnRef}
          type="button"
          className={`studio-btn ${exportOpen ? 'studio-btn-primary' : 'studio-btn-secondary'} desktop-export-btn`}
          aria-pressed={exportOpen}
          onClick={onToggleExport}
        >
          <Code2 size={14} aria-hidden="true" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
}
