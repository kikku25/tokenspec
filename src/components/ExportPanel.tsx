import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Check, Download, AlertTriangle, X } from 'lucide-react';
import type { DesignSystemState, ExportFormatId, ExportOptions } from '../types/tokens';
import { auditPalette } from '../lib/color';
import { buildSafeFilename, copyToClipboard, downloadTextFile } from '../lib/clipboard';
import { sanitizeCssPrefix } from '../lib/sanitize';
import { EXPORT_FORMATS, getExportFormat } from '../lib/exporters';
import { CodeViewer } from './CodeViewer';

interface ExportPanelProps {
  state: DesignSystemState;
  isOpen: boolean;
  onClose: () => void;
  onSetExportOptions: (partial: Partial<ExportOptions>, coalesceKey?: string) => void;
  onNotify: (text: string, tone?: 'neutral' | 'success' | 'warning') => void;
  onInspectContrast: () => void;
}

export function ExportPanel({
  state,
  isOpen,
  onClose,
  onSetExportOptions,
  onNotify,
  onInspectContrast,
}: ExportPanelProps) {
  const [formatId, setFormatId] = useState<ExportFormatId>('css');
  const [copied, setCopied] = useState(false);
  const [prefixDraft, setPrefixDraft] = useState(state.exportOptions.cssPrefix);
  const prefixFocusedRef = useRef(false);
  const copyTimerRef = useRef<number | null>(null);
  const tabRefs = useRef<Partial<Record<ExportFormatId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    if (!prefixFocusedRef.current) {
      setPrefixDraft(state.exportOptions.cssPrefix);
    }
  }, [state.exportOptions.cssPrefix]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const format = getExportFormat(formatId);
  const code = useMemo(() => format.generate(state), [format, state]);
  const filename = buildSafeFilename(state.name, format.filename, format.exactFilename);

  const failingLight = auditPalette(state.palettes.light, 'light').filter((c) => c.result.ratio < c.minRatio).length;
  const failingDark = auditPalette(state.palettes.dark, 'dark').filter((c) => c.result.ratio < c.minRatio).length;
  const totalFailures = failingLight + failingDark;
  const prefixNormalized = sanitizeCssPrefix(prefixDraft);
  const prefixAdjusted = prefixDraft.length > 0 && prefixNormalized !== prefixDraft && prefixDraft !== `${prefixNormalized}-`;

  if (!isOpen) return null;

  const handleCopy = async () => {
    const ok = await copyToClipboard(code);
    if (ok) {
      setCopied(true);
      onNotify(`Copied ${format.label} to clipboard`, 'success');
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1800);
    } else {
      onNotify('Clipboard unavailable — select text to copy', 'warning');
    }
  };

  const handleDownload = () => {
    downloadTextFile(filename, code, format.mimeType);
    onNotify(`Downloaded ${filename}`, 'success');
  };

  const moveFocusTo = (nextId: ExportFormatId) => {
    setFormatId(nextId);
    tabRefs.current[nextId]?.focus();
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = EXPORT_FORMATS.findIndex((f) => f.id === formatId);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      moveFocusTo(EXPORT_FORMATS[(idx + 1) % EXPORT_FORMATS.length]!.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      moveFocusTo(EXPORT_FORMATS[(idx - 1 + EXPORT_FORMATS.length) % EXPORT_FORMATS.length]!.id);
    } else if (e.key === 'Home') {
      e.preventDefault();
      moveFocusTo(EXPORT_FORMATS[0]!.id);
    } else if (e.key === 'End') {
      e.preventDefault();
      moveFocusTo(EXPORT_FORMATS[EXPORT_FORMATS.length - 1]!.id);
    }
  };

  return (
    <aside className="studio-export" aria-label="Export generated tokens">
      <div className="export-header">
        <span className="export-title">Export</span>
        <span className="export-filename" title={filename}>
          {filename}
        </span>
        <button
          type="button"
          className="studio-icon-btn"
          onClick={onClose}
          aria-label="Close export panel"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>

      <div
        className="export-tabs"
        role="tablist"
        aria-label="Export format"
        onKeyDown={handleTabKeyDown}
      >
        {EXPORT_FORMATS.map((f) => {
          const active = f.id === formatId;
          return (
            <button
              key={f.id}
              ref={(el) => {
                tabRefs.current[f.id] = el;
              }}
              type="button"
              role="tab"
              id={`export-tab-${f.id}`}
              aria-selected={active}
              aria-controls={active ? 'export-code-panel' : undefined}
              tabIndex={active ? 0 : -1}
              className={`export-tab ${active ? 'is-active' : ''}`}
              onClick={() => setFormatId(f.id)}
            >
              {f.shortLabel}
            </button>
          );
        })}
      </div>

      {totalFailures > 0 && (
        <div className="export-warning" role="note">
          <AlertTriangle size={14} aria-hidden="true" />
          <span>
            {totalFailures} contrast check{totalFailures === 1 ? '' : 's'} below target ({failingLight} light, {failingDark} dark).
          </span>
          <button type="button" className="export-warning-link" onClick={onInspectContrast}>
            Inspect
          </button>
        </div>
      )}

      <div className="export-options">
        <div className="export-prefix-row">
          <label htmlFor="export-css-prefix">CSS Prefix</label>
          <input
            id="export-css-prefix"
            type="text"
            value={prefixDraft}
            maxLength={20}
            placeholder="none (e.g. ui)"
            aria-describedby={prefixAdjusted ? 'export-prefix-hint' : undefined}
            onFocus={() => {
              prefixFocusedRef.current = true;
            }}
            onChange={(e) => {
              setPrefixDraft(e.target.value);
              onSetExportOptions({ cssPrefix: e.target.value }, 'css-prefix');
            }}
            onBlur={() => {
              prefixFocusedRef.current = false;
              setPrefixDraft(state.exportOptions.cssPrefix);
            }}
          />
        </div>
        {prefixAdjusted && (
          <div id="export-prefix-hint" className="export-prefix-hint">
            Normalized to <code>{prefixNormalized || '(none)'}</code>
          </div>
        )}

        <div className="export-toggles">
          {formatId === 'css' && (
            <>
              <label className="export-check">
                <input
                  type="checkbox"
                  checked={state.exportOptions.includeColorSchemeMedia}
                  onChange={(e) =>
                    onSetExportOptions({ includeColorSchemeMedia: e.target.checked })
                  }
                />
                <span>prefers-color-scheme</span>
              </label>
              <label className="export-check">
                <input
                  type="checkbox"
                  checked={state.exportOptions.includeUtilityHelpers}
                  onChange={(e) =>
                    onSetExportOptions({ includeUtilityHelpers: e.target.checked })
                  }
                />
                <span>Starter classes</span>
              </label>
            </>
          )}

          {(formatId === 'css' || formatId === 'tailwind') && (
            <label className="export-check">
              <input
                type="checkbox"
                checked={state.exportOptions.includeComments}
                onChange={(e) => onSetExportOptions({ includeComments: e.target.checked })}
              />
              <span>Comments</span>
            </label>
          )}

          {formatId === 'design-md' && (
            <label className="export-check">
              <input
                type="checkbox"
                checked={state.exportOptions.includeAgentInstructions}
                onChange={(e) =>
                  onSetExportOptions({ includeAgentInstructions: e.target.checked })
                }
              />
              <span>AI-agent usage guide</span>
            </label>
          )}
        </div>
      </div>

      <div className="export-code-wrap" id="export-code-panel" role="tabpanel" aria-labelledby={`export-tab-${formatId}`}>
        <CodeViewer code={code} language={format.language} />
      </div>

      <div className="export-footer">
        <button type="button" className="studio-btn studio-btn-secondary" onClick={handleCopy}>
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
        <button type="button" className="studio-btn studio-btn-primary" onClick={handleDownload}>
          <Download size={14} aria-hidden="true" />
          <span>Download {format.shortLabel}</span>
        </button>
      </div>
    </aside>
  );
}
