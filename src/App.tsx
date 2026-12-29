import { useCallback, useEffect, useRef, useState } from 'react';
import { SlidersHorizontal, Eye, Code2 } from 'lucide-react';
import { useTokenState } from './hooks/useTokenState';
import { useFontLoader } from './hooks/useFontLoader';
import { useToast } from './hooks/useToast';
import { copyToClipboard } from './lib/clipboard';
import { encodeStateToHash } from './lib/storage';
import { TopBar } from './components/TopBar';
import { ControlPanel, type InspectorTabId } from './components/ControlPanel';
import { PreviewStage } from './components/PreviewStage';
import { ExportPanel } from './components/ExportPanel';
import { Toast } from './components/Toast';

type MobileView = 'controls' | 'preview' | 'export';

const TEXT_INPUT_TYPES = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'number']);

function isTextEntryTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return true;
  if (target instanceof HTMLInputElement) {
    return TEXT_INPUT_TYPES.has(target.type);
  }
  return false;
}

function getInitialDesktopState(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(min-width: 1280px)').matches;
}

export function App() {
  const {
    state,
    canUndo,
    canRedo,
    undo,
    redo,
    setName,
    setMode,
    toggleMode,
    applyPreset,
    setColor,
    fixContrastPair,
    fixAllContrast,
    syncAccentsToOtherMode,
    randomizePalette,
    setRadius,
    setShape,
    setTypography,
    setExportOptions,
    reset,
  } = useTokenState();

  const { toast, show, dismiss, pause, resume } = useToast();
  const [inspectorTab, setInspectorTab] = useState<InspectorTabId>('palette');
  const [exportOpen, setExportOpen] = useState<boolean>(getInitialDesktopState);
  const [mobileView, setMobileView] = useState<MobileView>('preview');
  const [isDesktop, setIsDesktop] = useState<boolean>(getInitialDesktopState);
  const exportBtnRef = useRef<HTMLButtonElement | null>(null);
  const inspectTimerRef = useRef<number | null>(null);

  useFontLoader([
    state.typography.displayFont,
    state.typography.bodyFont,
    state.typography.monoFont,
  ]);

  // Keep breakpoint flags & mobile view coherent across window resizes.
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
      if (inspectTimerRef.current !== null) {
        window.clearTimeout(inspectTimerRef.current);
      }
    };
  }, []);

  const handleShare = useCallback(async () => {
    const hash = encodeStateToHash(state);
    const url = `${window.location.origin}${window.location.pathname}${window.location.search}${hash}`;
    try {
      window.history.replaceState(null, '', hash);
    } catch {
      // Ignore history restrictions in sandboxed environments.
    }
    const ok = await copyToClipboard(url);
    show(ok ? 'Share URL copied to clipboard' : 'Share URL updated in address bar', ok ? 'success' : 'neutral');
  }, [state, show]);

  const handleCopyHex = useCallback(
    async (hex: string, label: string) => {
      const ok = await copyToClipboard(hex);
      show(ok ? `Copied ${label}: ${hex}` : `${label}: ${hex}`, ok ? 'success' : 'warning');
    },
    [show],
  );

  const handleReset = useCallback(() => {
    reset();
    show('Reset to Editorial Paper defaults (Ctrl+Z to undo)', 'neutral');
  }, [reset, show]);

  const handleInspectContrast = useCallback(() => {
    setInspectorTab('palette');
    setMobileView('controls');
    if (inspectTimerRef.current !== null) {
      window.clearTimeout(inspectTimerRef.current);
    }
    inspectTimerRef.current = window.setTimeout(() => {
      const section = document.getElementById('contrast-audit-section');
      section?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'nearest',
      });
      const heading = section?.querySelector<HTMLElement>('h3');
      heading?.focus();
      inspectTimerRef.current = null;
    }, 60);
  }, []);

  const handleCloseExport = useCallback(() => {
    setExportOpen(false);
    if (mobileView === 'export') setMobileView('preview');
    exportBtnRef.current?.focus();
  }, [mobileView]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (!isTextEntryTarget(e.target)) {
          e.preventDefault();
          undo();
        }
        return;
      }
      if ((mod && e.key.toLowerCase() === 'z' && e.shiftKey) || (e.ctrlKey && e.key.toLowerCase() === 'y')) {
        if (!isTextEntryTarget(e.target)) {
          e.preventDefault();
          redo();
        }
        return;
      }
      // Require Alt+Shift+T (WCAG 2.1.4: avoid bare single-character global shortcuts).
      if (e.altKey && e.shiftKey && !mod && e.key.toLowerCase() === 't') {
        e.preventDefault();
        toggleMode();
        return;
      }
      if (e.key === 'Escape') {
        if (mobileView === 'export') {
          setMobileView('preview');
        } else if (!isDesktop && exportOpen) {
          setExportOpen(false);
          exportBtnRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, toggleMode, mobileView, isDesktop, exportOpen]);

  const isExportVisible = exportOpen || mobileView === 'export';

  return (
    <div className="studio-app" data-mobile-view={mobileView}>
      <TopBar
        name={state.name}
        mode={state.mode}
        canUndo={canUndo}
        canRedo={canRedo}
        exportOpen={exportOpen}
        exportBtnRef={exportBtnRef}
        onNameChange={setName}
        onModeChange={setMode}
        onUndo={undo}
        onRedo={redo}
        onReset={handleReset}
        onShare={handleShare}
        onToggleExport={() => setExportOpen((o) => !o)}
      />

      <div className={`studio-workspace ${isExportVisible ? 'has-export' : 'no-export'}`}>
        <ControlPanel
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          state={state}
          onApplyPreset={applyPreset}
          onSetColor={setColor}
          onFixPair={(fg, bg, min) => {
            fixContrastPair(fg, bg, min);
            show('Adjusted color contrast', 'success');
          }}
          onFixAll={() => {
            fixAllContrast();
            show('Auto-fixed failing contrast pairs', 'success');
          }}
          onSyncAccents={() => {
            syncAccentsToOtherMode();
            show('Synced accents to opposite mode', 'success');
          }}
          onRandomize={() => {
            randomizePalette();
            show('Generated flat dual-mode palette', 'success');
          }}
          onSetRadius={setRadius}
          onSetShape={setShape}
          onSetTypography={setTypography}
        />

        <PreviewStage
          state={state}
          onCopyHex={handleCopyHex}
          onInspectContrast={handleInspectContrast}
        />

        <ExportPanel
          state={state}
          isOpen={isExportVisible}
          onClose={handleCloseExport}
          onSetExportOptions={setExportOptions}
          onNotify={show}
          onInspectContrast={handleInspectContrast}
        />
      </div>

      <nav className="mobile-bottom-nav" aria-label="Workspace panels">
        <button
          type="button"
          className={mobileView === 'controls' ? 'is-active' : ''}
          aria-current={mobileView === 'controls' ? 'page' : undefined}
          onClick={() => setMobileView('controls')}
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          <span>Controls</span>
        </button>
        <button
          type="button"
          className={mobileView === 'preview' ? 'is-active' : ''}
          aria-current={mobileView === 'preview' ? 'page' : undefined}
          onClick={() => setMobileView('preview')}
        >
          <Eye size={16} aria-hidden="true" />
          <span>Preview</span>
        </button>
        <button
          type="button"
          className={mobileView === 'export' ? 'is-active' : ''}
          aria-current={mobileView === 'export' ? 'page' : undefined}
          onClick={() => setMobileView('export')}
        >
          <Code2 size={16} aria-hidden="true" />
          <span>Export</span>
        </button>
      </nav>

      <Toast toast={toast} onDismiss={dismiss} onPause={pause} onResume={resume} />
    </div>
  );
}

export default App;
