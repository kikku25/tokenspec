import { useEffect, useRef, useState } from 'react';
import { Shuffle, Wand2, RefreshCw } from 'lucide-react';
import {
  COLOR_ROLE_META,
  type ColorRoleKey,
  type ColorRoles,
  type ThemeMode,
} from '../types/tokens';
import { PRESETS } from '../data/presets';
import { auditPalette, normalizeHex } from '../lib/color';
import { ContrastBadge } from './ContrastBadge';

interface PaletteTabProps {
  mode: ThemeMode;
  activePresetId: string | null;
  palettes: Record<ThemeMode, ColorRoles>;
  onApplyPreset: (presetId: string) => void;
  onSetColor: (role: ColorRoleKey, hex: string, targetMode?: ThemeMode, coalesce?: boolean) => void;
  onFixPair: (fgKey: ColorRoleKey, bgKey: ColorRoleKey, minRatio: number) => void;
  onFixAll: () => void;
  onSyncAccents: () => void;
  onRandomize: () => void;
}

interface ColorInputRowProps {
  label: string;
  description: string;
  value: string;
  roleKey: ColorRoleKey;
  mode: ThemeMode;
  onCommit: (role: ColorRoleKey, hex: string, mode: ThemeMode, coalesce: boolean) => void;
}

function ColorInputRow({ label, description, value, roleKey, mode, onCommit }: ColorInputRowProps) {
  const [draft, setDraft] = useState(value);
  const [invalid, setInvalid] = useState(false);
  const focusedRef = useRef(false);
  const errorId = `hex-err-${mode}-${roleKey}`;

  // Avoid overwriting user's partial typing (e.g. typing "#abc" on the way to "#abc123").
  useEffect(() => {
    if (!focusedRef.current) {
      setDraft(value);
      setInvalid(false);
    }
  }, [value]);

  const handleTextChange = (raw: string) => {
    setDraft(raw);
    const trimmed = raw.trim();
    if (!trimmed) {
      setInvalid(true);
      return;
    }
    const norm = normalizeHex(trimmed);
    if (norm) {
      setInvalid(false);
      // Commit immediately for 6-digit hex, or on blur for 3-digit shorthand so typing 6 digits isn't hijacked.
      if (/^#?[0-9a-fA-F]{6}$/.test(trimmed)) {
        onCommit(roleKey, norm, mode, true);
      }
    } else {
      setInvalid(true);
    }
  };

  const handleBlur = () => {
    focusedRef.current = false;
    const norm = normalizeHex(draft);
    if (norm) {
      setDraft(norm);
      setInvalid(false);
      onCommit(roleKey, norm, mode, false);
    } else {
      setDraft(value);
      setInvalid(false);
    }
  };

  return (
    <div className="color-row">
      <div className="color-row-label">
        <span className="color-row-name">{label}</span>
        <span className="color-row-desc">{description}</span>
        {invalid && (
          <span id={errorId} className="color-error-hint" role="alert">
            Use #rgb or #rrggbb
          </span>
        )}
      </div>
      <div className="color-row-controls">
        <label className="color-swatch-picker">
          <input
            type="color"
            value={value}
            aria-label={`${label} color picker`}
            onChange={(e) => onCommit(roleKey, e.target.value, mode, true)}
          />
          <span className="color-swatch-fill" style={{ backgroundColor: value }} aria-hidden="true" />
        </label>
        <input
          type="text"
          className={`color-hex-input ${invalid ? 'is-invalid' : ''}`}
          value={draft}
          maxLength={7}
          spellCheck={false}
          aria-label={`${label} hex value`}
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
          onFocus={() => {
            focusedRef.current = true;
          }}
          onChange={(e) => handleTextChange(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              const norm = normalizeHex(draft);
              if (norm) {
                setDraft(norm);
                setInvalid(false);
                onCommit(roleKey, norm, mode, false);
              }
            } else if (e.key === 'Escape') {
              setDraft(value);
              setInvalid(false);
            }
          }}
        />
      </div>
    </div>
  );
}

const GROUPS = ['Surface & Ink', 'Brand & Accent', 'Semantic'] as const;

export function PaletteTab({
  mode,
  activePresetId,
  palettes,
  onApplyPreset,
  onSetColor,
  onFixPair,
  onFixAll,
  onSyncAccents,
  onRandomize,
}: PaletteTabProps) {
  const roles = palettes[mode];
  const audit = auditPalette(roles, mode);
  const failing = audit.filter((item) => item.result.ratio < item.minRatio);
  const otherModeLabel = mode === 'light' ? 'Dark' : 'Light';
  const auditHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const handleFixPair = (fgKey: ColorRoleKey, bgKey: ColorRoleKey, minRatio: number) => {
    onFixPair(fgKey, bgKey, minRatio);
    auditHeadingRef.current?.focus();
  };

  const handleFixAll = () => {
    onFixAll();
    auditHeadingRef.current?.focus();
  };

  return (
    <div className="inspector-section-stack">
      <section className="inspector-block">
        <div className="inspector-block-head">
          <h3 className="inspector-heading">Flat Presets</h3>
          <button
            type="button"
            className="text-action-btn"
            onClick={onRandomize}
            title="Generate harmonious dual-mode flat palette"
          >
            <Shuffle size={12} aria-hidden="true" />
            <span>Randomize</span>
          </button>
        </div>
        <div className="preset-grid">
          {PRESETS.map((preset) => {
            const preview = preset.palettes[mode];
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className={`preset-card ${isSelected ? 'is-selected' : ''}`}
                aria-pressed={isSelected}
                onClick={() => onApplyPreset(preset.id)}
              >
                <div className="preset-swatches" aria-hidden="true">
                  <span style={{ backgroundColor: preview.bg }} />
                  <span style={{ backgroundColor: preview.surface }} />
                  <span style={{ backgroundColor: preview.text }} />
                  <span style={{ backgroundColor: preview.primary }} />
                  <span style={{ backgroundColor: preview.accent }} />
                </div>
                <span className="preset-name">{preset.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="inspector-block" id="contrast-audit-section">
        <div className="inspector-block-head">
          <h3
            ref={auditHeadingRef}
            tabIndex={-1}
            className="inspector-heading focusable-heading"
          >
            Contrast Audit ({mode})
          </h3>
          {failing.length > 0 && (
            <button type="button" className="text-action-btn is-warning" onClick={handleFixAll}>
              <Wand2 size={12} aria-hidden="true" />
              <span>Fix all</span>
            </button>
          )}
        </div>
        <div className="audit-list">
          {audit.map((item) => {
            const isPassing = item.result.ratio >= item.minRatio;
            return (
              <div key={item.id} className="audit-row">
                <div className="audit-pair">
                  <span
                    className="audit-preview-chip"
                    style={{ backgroundColor: item.bg, color: item.fg }}
                    aria-hidden="true"
                  >
                    Aa
                  </span>
                  <span className="audit-label">{item.label}</span>
                </div>
                <div className="audit-actions">
                  <ContrastBadge result={item.result} />
                  {!isPassing && (
                    <button
                      type="button"
                      className="audit-fix-btn"
                      onClick={() => handleFixPair(item.fgKey, item.bgKey, item.minRatio)}
                      title={`Auto-adjust ${item.fgKey} to meet >= ${item.minRatio}:1`}
                    >
                      Fix
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="inspector-block">
        <div className="inspector-block-head">
          <h3 className="inspector-heading">Editing {mode === 'light' ? 'Day (Light)' : 'Night (Dark)'}</h3>
          <button
            type="button"
            className="text-action-btn"
            onClick={onSyncAccents}
            title={`Derive matching primary & accent tones for ${otherModeLabel} mode`}
          >
            <RefreshCw size={12} aria-hidden="true" />
            <span>Sync to {otherModeLabel}</span>
          </button>
        </div>

        {GROUPS.map((group) => (
          <div key={group} className="color-group">
            <h4 className="color-group-title">{group}</h4>
            <div className="color-rows">
              {COLOR_ROLE_META.filter((m) => m.group === group).map((meta) => (
                <ColorInputRow
                  key={`${mode}-${meta.key}`}
                  label={meta.label}
                  description={meta.description}
                  value={roles[meta.key]}
                  roleKey={meta.key}
                  mode={mode}
                  onCommit={onSetColor}
                />
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
