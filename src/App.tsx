import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SlidersHorizontal, Eye, Code2 } from 'lucide-react';
import type { ExportFormatId, SavedSystemEntry, SceneId } from './types/tokens';
import { PRESETS } from './data/presets';
import { ARCHETYPES } from './data/archetypes';
import { useTokenState } from './hooks/useTokenState';
import { useFontLoader } from './hooks/useFontLoader';
import { useToast } from './hooks/useToast';
import { copyToClipboard } from './lib/clipboard';
import { encodeStateToHash, loadLayoutPrefs, loadLibrary, saveLayoutPrefs, saveLibrary } from './lib/storage';
import { TopBar } from './components/TopBar';
import { ControlPanel, type InspectorTabId } from './components/ControlPanel';
import { PreviewStage } from './components/PreviewStage';
import { ExportPanel } from './components/ExportPanel';
import { ImportModal } from './components/ImportModal';
import { LintModal } from './components/LintModal';
import { CommandPalette, type CommandItem } from './components/CommandPalette';
import { LibraryModal } from './components/LibraryModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { Toast } from './components/Toast';

type MobileView = 'controls' | 'preview' | 'export';

const TEXT_INPUT_TYPES = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'number']);

function isTextEntryTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return true;
  if (target instanceof HTMLInputElement) return TEXT_INPUT_TYPES.has(target.type);
  return false;
}

function getInitialDesktopState(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(min-width: 1280px)').matches;
}

export function App() {
  const token = useTokenState();
  const { state } = token;
  const { toast, show, dismiss, pause, resume } = useToast();

  const [inspectorTab, setInspectorTab] = useState<InspectorTabId>('palette');
  const [scene, setScene] = useState<SceneId>(token.initialScene);
  const [exportFormat, setExportFormat] = useState<ExportFormatId>(token.initialExportFormat);
  const [exportOpen, setExportOpen] = useState<boolean>(getInitialDesktopState);
  const [mobileView, setMobileView] = useState<MobileView>('preview');
  const [isDesktop, setIsDesktop] = useState<boolean>(getInitialDesktopState);
  const [splitView, setSplitView] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [highlightRole, setHighlightRole] = useState<string | null>(null);
  const [layout, setLayout] = useState(loadLayoutPrefs);

  const [importOpen, setImportOpen] = useState(false);
  const [lintOpen, setLintOpen] = useState(false);
  const [commandsOpen, setCommandsOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [libraryEntries, setLibraryEntries] = useState<SavedSystemEntry[]>(() =>
    typeof window === 'undefined' ? [] : loadLibrary(),
  );

  const exportBtnRef = useRef<HTMLButtonElement | null>(null);
  const inspectTimerRef = useRef<number | null>(null);

  useFontLoader([state.typography.displayFont, state.typography.bodyFont, state.typography.monoFont]);

  useEffect(() => {
    saveLayoutPrefs(layout);
  }, [layout]);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const desktopMq = window.matchMedia('(min-width: 1280px)');
    const tabletUpMq = window.matchMedia('(min-width: 768px)');
    const onDesktopChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    const onTabletUpChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileView('preview');
    };
    desktopMq.addEventListener('change', onDesktopChange);
    tabletUpMq.addEventListener('change', onTabletUpChange);
    return () => {
      desktopMq.removeEventListener('change', onDesktopChange);
      tabletUpMq.removeEventListener('change', onTabletUpChange);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (inspectTimerRef.current !== null) window.clearTimeout(inspectTimerRef.current);
    };
  }, []);

  const handleShare = useCallback(async () => {
    const hash = encodeStateToHash(state);
    const params = new URLSearchParams(window.location.search);
    params.delete('preset');
    params.delete('mode');
    const qs = params.toString();
    const search = qs ? `?${qs}` : '';
    const url = `${window.location.origin}${window.location.pathname}${search}${hash}`;
    try {
      window.history.replaceState(null, '', `${window.location.pathname}${search}${hash}`);
    } catch {
      // Ignore history restrictions in sandboxed environments.
    }
    const ok = await copyToClipboard(url);
    show(ok ? 'Share URL copied to clipboard' : 'Share URL updated in address bar', ok ? 'success' : 'neutral');
  }, [state, show]);

  const handleCopyHex = useCallback(async (hex: string, label: string) => {
    const ok = await copyToClipboard(hex);
    show(ok ? `Copied ${label}: ${hex}` : `${label}: ${hex}`, ok ? 'success' : 'warning');
  }, [show]);

  const handleReset = useCallback(() => {
    token.reset();
    show('Reset to Editorial Paper defaults (Ctrl+Z to undo)', 'neutral');
  }, [token, show]);

  const handleInspectContrast = useCallback(() => {
    setZenMode(false);
    setInspectorTab('palette');
    setMobileView('controls');
    if (inspectTimerRef.current !== null) window.clearTimeout(inspectTimerRef.current);
    inspectTimerRef.current = window.setTimeout(() => {
      const section = document.getElementById('contrast-audit-section');
      section?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'nearest',
      });
      section?.querySelector<HTMLElement>('h3')?.focus();
      inspectTimerRef.current = null;
    }, 60);
  }, []);

  const handleCloseExport = useCallback(() => {
    setExportOpen(false);
    if (mobileView === 'export') setMobileView('preview');
    exportBtnRef.current?.focus();
  }, [mobileView]);

  const persistLibrary = useCallback((next: SavedSystemEntry[]): boolean => {
    const ok = saveLibrary(next);
    if (!ok) {
      show('Could not save: browser storage limit reached (128 KB max)', 'warning');
      return false;
    }
    setLibraryEntries(next);
    return true;
  }, [show]);

  const handleSaveToLibrary = useCallback(() => {
    const entry: SavedSystemEntry = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      savedAt: new Date().toISOString(),
      state,
    };
    if (persistLibrary([entry, ...libraryEntries].slice(0, 25))) {
      show(`Saved “${state.name || 'Untitled System'}” to local library`, 'success');
    }
  }, [libraryEntries, persistLibrary, state, show]);

  const startResize = useCallback((side: 'inspector' | 'export', e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = side === 'inspector' ? layout.inspectorWidth : layout.exportWidth;
    const prevSelect = document.body.style.userSelect;
    document.body.style.userSelect = 'none';
    const onMove = (moveEvent: PointerEvent) => {
      const delta = moveEvent.clientX - startX;
      setLayout((prev) => ({
        ...prev,
        ...(side === 'inspector'
          ? { inspectorWidth: Math.max(260, Math.min(440, Math.round(startWidth + delta))) }
          : { exportWidth: Math.max(320, Math.min(600, Math.round(startWidth - delta))) }),
      }));
    };
    const onUp = () => {
      document.body.style.userSelect = prevSelect;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }, [layout.inspectorWidth, layout.exportWidth]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandsOpen((o) => !o);
        return;
      }
      if (e.key === '?' && e.shiftKey && !mod && !isTextEntryTarget(e.target)) {
        e.preventDefault();
        setShortcutsOpen((o) => !o);
        return;
      }
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (!isTextEntryTarget(e.target)) { e.preventDefault(); token.undo(); }
        return;
      }
      if ((mod && e.key.toLowerCase() === 'z' && e.shiftKey) || (e.ctrlKey && e.key.toLowerCase() === 'y')) {
        if (!isTextEntryTarget(e.target)) { e.preventDefault(); token.redo(); }
        return;
      }
      if (e.altKey && e.shiftKey && !mod && e.key.toLowerCase() === 't') {
        e.preventDefault();
        token.toggleMode();
        return;
      }
      if (e.key === 'Escape') {
        if (commandsOpen) setCommandsOpen(false);
        else if (importOpen) setImportOpen(false);
        else if (lintOpen) setLintOpen(false);
        else if (libraryOpen) setLibraryOpen(false);
        else if (shortcutsOpen) setShortcutsOpen(false);
        else if (zenMode) setZenMode(false);
        else if (mobileView === 'export') setMobileView('preview');
        else if (!isDesktop && exportOpen) {
          setExportOpen(false);
          exportBtnRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [token, commandsOpen, importOpen, lintOpen, libraryOpen, shortcutsOpen, zenMode, mobileView, isDesktop, exportOpen]);

  const commands = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [
      { id: 'act-mode', group: 'Action', label: `Switch to ${state.mode === 'light' ? 'Night (Dark)' : 'Day (Light)'} Mode`, hint: 'Alt+Shift+T', run: token.toggleMode },
      { id: 'act-split', group: 'Action', label: splitView ? 'Exit Day/Night Split View' : 'Open Day/Night Split View', run: () => setSplitView((v) => !v) },
      { id: 'act-zen', group: 'Action', label: zenMode ? 'Exit Full-Screen Preview' : 'Enter Full-Screen Preview', run: () => setZenMode((v) => !v) },
      { id: 'act-import', group: 'Action', label: 'Import Tokens / Brand Hex / Image', run: () => setImportOpen(true) },
      { id: 'act-lint', group: 'Action', label: 'Open Token Drift Linter', run: () => setLintOpen(true) },
      { id: 'act-lib', group: 'Action', label: 'Open Saved Systems Library', run: () => setLibraryOpen(true) },
      { id: 'act-fix', group: 'Action', label: 'Auto-Fix All Contrast Pairs', run: () => { token.fixAllContrast(); show('Auto-fixed failing contrast pairs', 'success'); } },
      { id: 'act-rand', group: 'Action', label: 'Randomize OKLCH Palette', run: () => { token.randomizePalette(); show('Generated OKLCH dual-mode palette', 'success'); } },
      { id: 'act-share', group: 'Action', label: 'Copy Shareable URL', run: () => void handleShare() },
      { id: 'act-reset', group: 'Action', label: 'Reset to Editorial Paper Defaults', run: handleReset },
    ];
    for (const s of [
      ['dashboard', 'SaaS Dashboard'],
      ['foundations', 'Foundation Cards'],
      ['states', 'Interactive States Matrix'],
      ['editorial', 'Editorial Docs'],
      ['scales', 'OKLCH 50–950 Scales'],
    ] as const) {
      items.push({ id: `scene-${s[0]}`, group: 'Scene', label: s[1], run: () => { setScene(s[0]); setMobileView('preview'); } });
    }
    for (const a of ARCHETYPES) {
      items.push({ id: `arch-${a.id}`, group: 'Archetype', label: a.label, hint: a.description, run: () => { token.applyArchetype(a.id); show(`Applied ${a.label} archetype`, 'success'); } });
    }
    for (const p of PRESETS) {
      items.push({ id: `preset-${p.id}`, group: 'Preset', label: p.name, hint: p.tagline, run: () => token.applyPreset(p.id) });
    }
    for (const f of [
      ['css', 'CSS Variables (tokens.css)'],
      ['design-md', 'DESIGN.md v2 Spec'],
      ['tailwind', 'Tailwind v4 (theme.css)'],
      ['shadcn', 'shadcn/ui (globals.css OKLCH)'],
      ['dtcg', 'W3C DTCG 2025.10 (tokens.json)'],
      ['agents', 'AI Agent Pack (AGENTS/CLAUDE/.mdc)'],
    ] as const) {
      items.push({
        id: `exp-${f[0]}`,
        group: 'Export',
        label: f[1],
        run: () => { setExportFormat(f[0]); setExportOpen(true); setMobileView('export'); },
      });
    }
    return items;
  }, [state.mode, splitView, zenMode, token, show, handleShare, handleReset]);

  const isExportVisible = exportOpen || mobileView === 'export';
  const gridCols = zenMode
    ? 'minmax(0, 1fr)'
    : isExportVisible
      ? `${layout.inspectorWidth}px 5px minmax(0, 1fr) 5px ${layout.exportWidth}px`
      : `${layout.inspectorWidth}px 5px minmax(0, 1fr)`;

  return (
    <div className={`studio-app ${zenMode ? 'is-zen' : ''}`} data-mobile-view={mobileView}>
      <TopBar
        name={state.name}
        mode={state.mode}
        canUndo={token.canUndo}
        canRedo={token.canRedo}
        exportOpen={exportOpen}
        exportBtnRef={exportBtnRef}
        onNameChange={token.setName}
        onModeChange={token.setMode}
        onUndo={token.undo}
        onRedo={token.redo}
        onReset={handleReset}
        onShare={handleShare}
        onToggleExport={() => { setZenMode(false); setExportOpen((o) => !o); }}
        onOpenImport={() => setImportOpen(true)}
        onOpenLint={() => setLintOpen(true)}
        onOpenLibrary={() => setLibraryOpen(true)}
        onOpenCommands={() => setCommandsOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <div
        className={`studio-workspace ${isExportVisible ? 'has-export' : 'no-export'} ${zenMode ? 'is-zen' : ''}`}
        style={isDesktop ? { gridTemplateColumns: gridCols } : undefined}
      >
        {!zenMode && (
          <ControlPanel
            activeTab={inspectorTab}
            onTabChange={setInspectorTab}
            state={state}
            lockedRoles={token.lockedRoles}
            onApplyPreset={token.applyPreset}
            onApplyArchetype={(id) => { token.applyArchetype(id); show('Applied full-system archetype', 'success'); }}
            onToggleLockRole={token.toggleLockRole}
            onHighlightRole={setHighlightRole}
            onSetColor={token.setColor}
            onFixPair={(fg, bg, min) => { token.fixContrastPair(fg, bg, min); show('Adjusted color contrast', 'success'); }}
            onFixAll={() => { token.fixAllContrast(); show('Auto-fixed failing contrast pairs', 'success'); }}
            onSyncAccents={() => { token.syncAccentsToOtherMode(); show('Synced accents to opposite mode', 'success'); }}
            onRandomize={() => { token.randomizePalette(); show('Generated OKLCH palette (respecting locks)', 'success'); }}
            onSetRadius={token.setRadius}
            onSetShape={token.setShape}
            onSetTypography={token.setTypography}
          />
        )}

        {!zenMode && isDesktop && (
          <div
            className="pane-resizer"
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="Resize controls panel"
            aria-valuemin={260}
            aria-valuemax={440}
            aria-valuenow={layout.inspectorWidth}
            onPointerDown={(e) => startResize('inspector', e)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') setLayout((p) => ({ ...p, inspectorWidth: Math.max(260, p.inspectorWidth - 16) }));
              if (e.key === 'ArrowRight') setLayout((p) => ({ ...p, inspectorWidth: Math.min(440, p.inspectorWidth + 16) }));
            }}
          />
        )}

        <PreviewStage
          state={state}
          scene={scene}
          splitView={splitView}
          zenMode={zenMode}
          highlightRole={highlightRole}
          onSceneChange={setScene}
          onToggleSplitView={() => setSplitView((v) => !v)}
          onToggleZenMode={() => setZenMode((v) => !v)}
          onCopyHex={handleCopyHex}
          onInspectContrast={handleInspectContrast}
        />

        {!zenMode && isDesktop && isExportVisible && (
          <div
            className="pane-resizer"
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="Resize export panel"
            aria-valuemin={320}
            aria-valuemax={600}
            aria-valuenow={layout.exportWidth}
            onPointerDown={(e) => startResize('export', e)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') setLayout((p) => ({ ...p, exportWidth: Math.min(600, p.exportWidth + 16) }));
              if (e.key === 'ArrowRight') setLayout((p) => ({ ...p, exportWidth: Math.max(320, p.exportWidth - 16) }));
            }}
          />
        )}

        {!zenMode && (
          <ExportPanel
            state={state}
            formatId={exportFormat}
            isOpen={isExportVisible}
            onFormatChange={setExportFormat}
            onClose={handleCloseExport}
            onSetExportOptions={token.setExportOptions}
            onNotify={show}
            onInspectContrast={handleInspectContrast}
          />
        )}
      </div>

      <nav className="mobile-bottom-nav" aria-label="Workspace panels">
        <button type="button" className={mobileView === 'controls' ? 'is-active' : ''} aria-current={mobileView === 'controls' ? 'page' : undefined} onClick={() => setMobileView('controls')}>
          <SlidersHorizontal size={16} aria-hidden="true" /><span>Controls</span>
        </button>
        <button type="button" className={mobileView === 'preview' ? 'is-active' : ''} aria-current={mobileView === 'preview' ? 'page' : undefined} onClick={() => setMobileView('preview')}>
          <Eye size={16} aria-hidden="true" /><span>Preview</span>
        </button>
        <button type="button" className={mobileView === 'export' ? 'is-active' : ''} aria-current={mobileView === 'export' ? 'page' : undefined} onClick={() => setMobileView('export')}>
          <Code2 size={16} aria-hidden="true" /><span>Export</span>
        </button>
      </nav>

      <ImportModal
        isOpen={importOpen}
        state={state}
        onClose={() => setImportOpen(false)}
        onApplyState={(next, label) => { token.replaceState(next); show(label, 'success'); }}
      />
      <LintModal isOpen={lintOpen} state={state} onClose={() => setLintOpen(false)} onNotify={show} />
      <CommandPalette isOpen={commandsOpen} commands={commands} onClose={() => setCommandsOpen(false)} />
      <LibraryModal
        isOpen={libraryOpen}
        current={state}
        entries={libraryEntries}
        onClose={() => setLibraryOpen(false)}
        onSaveCurrent={handleSaveToLibrary}
        onLoadEntry={(entry) => { token.replaceState(entry.state); show(`Loaded “${entry.state.name}”`, 'success'); }}
        onDeleteEntry={(id) => persistLibrary(libraryEntries.filter((e) => e.id !== id))}
        onImportStates={(states) => {
          const added = states.map((s) => ({ id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, savedAt: new Date().toISOString(), state: s }));
          return persistLibrary([...added, ...libraryEntries].slice(0, 25));
        }}
        onNotify={show}
      />
      <ShortcutsModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <Toast toast={toast} onDismiss={dismiss} onPause={pause} onResume={resume} />
    </div>
  );
}

export default App;
