import { type RefObject } from 'react';
import {
  Sun,
  Moon,
  Undo2,
  Redo2,
  RotateCcw,
  Share2,
  Code2,
  Upload,
  ShieldAlert,
  FolderOpen,
  Search,
  HelpCircle,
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
  onOpenImport: () => void;
  onOpenLint: () => void;
  onOpenLibrary: () => void;
  onOpenCommands: () => void;
  onOpenShortcuts: () => void;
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
  onOpenImport,
  onOpenLint,
  onOpenLibrary,
  onOpenCommands,
  onOpenShortcuts,
}: TopBarProps) {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform);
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
        <label htmlFor="system-name-input" className="sr-only">Design system name</label>
        <input
          id="system-name-input"
          className="system-name-input"
          type="text"
          value={name}
          maxLength={60}
          placeholder="Untitled System"
          onChange={(e) => onNameChange(e.target.value)}
        />
        <button
          type="button"
          className="cmd-trigger"
          onClick={onOpenCommands}
          aria-label="Open command palette"
          title="Open command palette (Ctrl+K)"
        >
          <Search size={13} aria-hidden="true" />
          <span className="hide-mobile">Search…</span>
          <kbd className="hide-mobile">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
        </button>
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
          <button type="button" className="studio-icon-btn" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)" aria-label="Undo">
            <Undo2 size={15} aria-hidden="true" />
          </button>
          <button type="button" className="studio-icon-btn" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo">
            <Redo2 size={15} aria-hidden="true" />
          </button>
          <button type="button" className="studio-icon-btn" onClick={onReset} title="Reset to default preset" aria-label="Reset design system">
            <RotateCcw size={15} aria-hidden="true" />
          </button>
        </div>

        <button type="button" className="studio-btn studio-btn-secondary hide-tablet" onClick={onOpenImport} title="Import CSS, Tailwind, DTCG, DESIGN.md, or Image">
          <Upload size={14} aria-hidden="true" />
          <span>Import</span>
        </button>

        <button type="button" className="studio-btn studio-btn-secondary hide-tablet" onClick={onOpenLint} title="Check pasted code for token drift">
          <ShieldAlert size={14} aria-hidden="true" />
          <span>Lint</span>
        </button>

        <button type="button" className="studio-icon-btn hide-xs" onClick={onOpenLibrary} title="Saved systems library" aria-label="Open saved systems library">
          <FolderOpen size={15} aria-hidden="true" />
        </button>

        <button type="button" className="studio-icon-btn hide-xs" onClick={onOpenShortcuts} title="Keyboard shortcuts (Shift+?)" aria-label="Keyboard shortcuts">
          <HelpCircle size={15} aria-hidden="true" />
        </button>

        <button type="button" className="studio-btn studio-btn-secondary hide-xs" onClick={onShare} title="Copy shareable URL">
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
