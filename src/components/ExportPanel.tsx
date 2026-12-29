import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Check, Download, AlertTriangle, X, Package } from 'lucide-react';
import type {
  ColorOutputFormat,
  DesignSystemState,
  ExportFormatId,
  ExportOptions,
  TokenTarget,
} from '../types/tokens';
import { auditPalette } from '../lib/color';
import {
  buildSafeFilename,
  copyToClipboard,
  downloadBinaryFile,
  downloadTextFile,
} from '../lib/clipboard';
import { sanitizeCssPrefix, slugify } from '../lib/sanitize';
import { buildZipArchive } from '../lib/zip';
import { EXPORT_FORMATS, getExportFormat } from '../lib/exporters';
import { generateCssVariables } from '../lib/exporters/css';
import { generateDesignMd } from '../lib/exporters/designMd';
import { generateTailwindV4Theme } from '../lib/exporters/tailwind';
import { generateShadcnTheme } from '../lib/exporters/shadcn';
import { generateDtcgJson } from '../lib/exporters/dtcg';
import {
  generateAgentSnippet,
  type AgentSnippetKind,
  type PromptTaskKind,
} from '../lib/exporters/agents';
import { CodeViewer } from './CodeViewer';

interface ExportPanelProps {
  state: DesignSystemState;
  formatId: ExportFormatId;
  isOpen: boolean;
  onFormatChange: (id: ExportFormatId) => void;
  onClose: () => void;
  onSetExportOptions: (partial: Partial<ExportOptions>, coalesceKey?: string) => void;
  onNotify: (text: string, tone?: 'neutral' | 'success' | 'warning') => void;
  onInspectContrast: () => void;
}

const AGENT_FILENAME: Record<AgentSnippetKind, string> = {
  'agents-md': 'AGENTS.md',
  'claude-md': 'CLAUDE.md',
  'cursor-mdc': 'design.mdc',
  prompt: 'ai-prompt.md',
};

export function ExportPanel({
  state,
  formatId,
  isOpen,
  onFormatChange,
  onClose,
  onSetExportOptions,
  onNotify,
  onInspectContrast,
}: ExportPanelProps) {
  const [copied, setCopied] = useState(false);
  const [agentKind, setAgentKind] = useState<AgentSnippetKind>('agents-md');
  const [promptTask, setPromptTask] = useState<PromptTaskKind>('dashboard');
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
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const format = getExportFormat(formatId);
  const code = useMemo(() => {
    if (formatId === 'agents') {
      return generateAgentSnippet(state, agentKind, promptTask);
    }
    return format.generate(state);
  }, [format, formatId, state, agentKind, promptTask]);

  const filename = formatId === 'agents'
    ? AGENT_FILENAME[agentKind]
    : buildSafeFilename(state.name, format.filename, format.exactFilename);

  const failingLight = auditPalette(state.palettes.light, 'light').filter((c) => c.result.ratio < c.minRatio).length;
  const failingDark = auditPalette(state.palettes.dark, 'dark').filter((c) => c.result.ratio < c.minRatio).length;
  const totalFailures = failingLight + failingDark;
  const prefixNormalized = sanitizeCssPrefix(prefixDraft);
  const prefixAdjusted = prefixDraft.length > 0 && prefixNormalized !== prefixDraft && prefixDraft !== `${prefixNormalized}-`;
  const showPrefixInput = formatId === 'css' || formatId === 'tailwind';

  if (!isOpen) return null;

  const handleCopy = async () => {
    const ok = await copyToClipboard(code);
    if (ok) {
      setCopied(true);
      onNotify(`Copied ${formatId === 'agents' ? filename : format.label} to clipboard`, 'success');
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => { setCopied(false); copyTimerRef.current = null; }, 1800);
    } else {
      onNotify('Clipboard unavailable — select text to copy', 'warning');
    }
  };

  const handleDownload = () => {
    downloadTextFile(filename, code, format.mimeType);
    onNotify(`Downloaded ${filename}`, 'success');
  };

  const handleDownloadKit = () => {
    const slug = slugify(state.name);
    const zipBytes = buildZipArchive([
      { name: 'DESIGN.md', content: generateDesignMd(state) },
      { name: 'tokens.css', content: generateCssVariables(state) },
      { name: 'theme.css', content: generateTailwindV4Theme(state) },
      { name: 'globals.css', content: generateShadcnTheme(state) },
      { name: 'tokens.json', content: generateDtcgJson(state) },
      { name: 'AGENTS.md', content: generateAgentSnippet(state, 'agents-md') },
      { name: '.cursor/rules/design.mdc', content: generateAgentSnippet(state, 'cursor-mdc') },
    ]);
    downloadBinaryFile(`${slug}-tokenspec-kit.zip`, zipBytes, 'application/zip');
    onNotify(`Downloaded ${slug}-tokenspec-kit.zip (7 files)`, 'success');
  };

  const moveFocusTo = (nextId: ExportFormatId) => {
    onFormatChange(nextId);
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
        <span className="export-filename" title={filename}>{filename}</span>
        <button type="button" className="studio-icon-btn" onClick={handleDownloadKit} title="Download full repo kit (.zip)" aria-label="Download full repo kit ZIP">
          <Package size={15} aria-hidden="true" />
        </button>
        <button type="button" className="studio-icon-btn" onClick={onClose} aria-label="Close export panel">
          <X size={15} aria-hidden="true" />
        </button>
      </div>

      <div className="export-tabs export-tabs-6" role="tablist" aria-label="Export format" onKeyDown={handleTabKeyDown}>
        {EXPORT_FORMATS.map((f) => {
          const active = f.id === formatId;
          return (
            <button
              key={f.id}
              ref={(el) => { tabRefs.current[f.id] = el; }}
              type="button"
              role="tab"
              id={`export-tab-${f.id}`}
              aria-selected={active}
              aria-controls={active ? 'export-code-panel' : undefined}
              tabIndex={active ? 0 : -1}
              className={`export-tab ${active ? 'is-active' : ''}`}
              onClick={() => onFormatChange(f.id)}
            >
              {f.shortLabel}
            </button>
          );
        })}
      </div>

      {totalFailures > 0 && (
        <div className="export-warning" role="note">
          <AlertTriangle size={14} aria-hidden="true" />
          <span>{totalFailures} check{totalFailures === 1 ? '' : 's'} below target ({failingLight}L / {failingDark}D).</span>
          <button type="button" className="export-warning-link" onClick={onInspectContrast}>Inspect</button>
        </div>
      )}

      <div className="export-options">
        {showPrefixInput && (
          <>
            <div className="export-prefix-row">
              <label htmlFor="export-css-prefix">CSS Prefix</label>
              <input
                id="export-css-prefix"
                type="text"
                value={prefixDraft}
                maxLength={20}
                placeholder="none (e.g. ui)"
                aria-describedby={prefixAdjusted ? 'export-prefix-hint' : undefined}
                onFocus={() => { prefixFocusedRef.current = true; }}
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
          </>
        )}

        {(formatId === 'css' || formatId === 'tailwind') && (
          <div className="export-prefix-row">
            <label htmlFor="export-color-fmt">Color Format</label>
            <select
              id="export-color-fmt"
              className="export-mini-select"
              value={state.exportOptions.colorFormat ?? 'hex'}
              onChange={(e) => onSetExportOptions({ colorFormat: e.target.value as ColorOutputFormat })}
            >
              <option value="hex">Hex (#rrggbb)</option>
              <option value="oklch">OKLCH</option>
            </select>
          </div>
        )}

        {formatId === 'design-md' && (
          <div className="export-prefix-row">
            <label htmlFor="export-target">Token Target</label>
            <select
              id="export-target"
              className="export-mini-select"
              value={state.exportOptions.tokenTarget ?? 'css'}
              onChange={(e) => onSetExportOptions({ tokenTarget: e.target.value as TokenTarget })}
            >
              <option value="css">CSS Variables</option>
              <option value="tailwind">Tailwind v4</option>
              <option value="shadcn">shadcn/ui (OKLCH)</option>
            </select>
          </div>
        )}

        {formatId === 'agents' && (
          <div className="export-sub-controls">
            <div className="sc-segment export-sub-seg" role="group" aria-label="Agent file type">
              {([
                ['agents-md', 'AGENTS.md'],
                ['claude-md', 'CLAUDE.md'],
                ['cursor-mdc', '.mdc'],
                ['prompt', 'Prompt'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={agentKind === id}
                  className={agentKind === id ? 'is-active' : ''}
                  onClick={() => setAgentKind(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            {agentKind === 'prompt' && (
              <div className="export-prefix-row">
                <label htmlFor="agent-prompt-task">Task</label>
                <select id="agent-prompt-task" className="export-mini-select" value={promptTask} onChange={(e) => setPromptTask(e.target.value as PromptTaskKind)}>
                  <option value="dashboard">SaaS Dashboard</option>
                  <option value="pricing">Pricing Page</option>
                  <option value="settings">Settings Form</option>
                  <option value="docs">Docs Page</option>
                </select>
              </div>
            )}
          </div>
        )}

        <div className="export-toggles">
          {formatId === 'css' && (
            <>
              <label className="export-check">
                <input type="checkbox" checked={state.exportOptions.includeColorSchemeMedia} onChange={(e) => onSetExportOptions({ includeColorSchemeMedia: e.target.checked })} />
                <span>prefers-color-scheme</span>
              </label>
              <label className="export-check">
                <input type="checkbox" checked={state.exportOptions.includeUtilityHelpers} onChange={(e) => onSetExportOptions({ includeUtilityHelpers: e.target.checked })} />
                <span>Starter classes</span>
              </label>
            </>
          )}
          {(formatId === 'css' || formatId === 'tailwind' || formatId === 'shadcn') && (
            <label className="export-check">
              <input type="checkbox" checked={state.exportOptions.includeComments} onChange={(e) => onSetExportOptions({ includeComments: e.target.checked })} />
              <span>Comments</span>
            </label>
          )}
          {formatId === 'design-md' && (
            <>
              <label className="export-check">
                <input type="checkbox" checked={state.exportOptions.embedCssTokens} onChange={(e) => onSetExportOptions({ embedCssTokens: e.target.checked })} />
                <span>Embed CSS</span>
              </label>
              <label className="export-check">
                <input type="checkbox" checked={state.exportOptions.includeAgentInstructions} onChange={(e) => onSetExportOptions({ includeAgentInstructions: e.target.checked })} />
                <span>Agent note</span>
              </label>
            </>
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
          <span>Download {formatId === 'agents' ? AGENT_FILENAME[agentKind] : format.shortLabel}</span>
        </button>
      </div>
    </aside>
  );
}
