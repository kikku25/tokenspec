import { useEffect, useRef, useState } from 'react';
import { Shuffle, Wand2, RefreshCw, Lock, Unlock } from 'lucide-react';
import {
  COLOR_ROLE_META,
  type ColorRoleKey,
  type ColorRoles,
  type ThemeMode,
} from '../types/tokens';
import { PRESETS } from '../data/presets';
import { ARCHETYPES } from '../data/archetypes';
import { auditPalette, normalizeHex } from '../lib/color';
import { ContrastBadge } from './ContrastBadge';

interface PaletteTabProps {
  mode: ThemeMode;
  activePresetId: string | null;
  palettes: Record<ThemeMode, ColorRoles>;
  lockedRoles: Partial<Record<ColorRoleKey, boolean>>;
  onApplyPreset: (presetId: string) => void;
  onApplyArchetype: (archetypeId: string) => void;
  onToggleLockRole: (role: ColorRoleKey) => void;
  onHighlightRole: (role: string | null) => void;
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
  locked: boolean;
  onToggleLock: (role: ColorRoleKey) => void;
  onHighlight: (role: string | null) => void;
  onCommit: (role: ColorRoleKey, hex: string, mode: ThemeMode, coalesce: boolean) => void;
}

function ColorInputRow({
  label,
  description,
  value,
  roleKey,
  mode,
  locked,
  onToggleLock,
  onHighlight,
  onCommit,
}: ColorInputRowProps) {
  const [draft, setDraft] = useState(value);
  const [invalid, setInvalid] = useState(false);
  const focusedRef = useRef(false);
  const errorId = `hex-err-${mode}-${roleKey}`;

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
    <div
      className="color-row"
      onMouseEnter={() => onHighlight(roleKey)}
      onMouseLeave={() => onHighlight(null)}
    >
      <div className="color-row-label">
        <span className="color-row-name">{label}</span>
        <span className="color-row-desc">{description}</span>
        {invalid && <span id={errorId} className="color-error-hint" role="alert">Use #rgb or #rrggbb</span>}
      </div>
      <div className="color-row-controls">
        <button
          type="button"
          className={`lock-role-btn ${locked ? 'is-locked' : ''}`}
          aria-pressed={locked}
          aria-label={locked ? `Unlock ${label} during randomize` : `Lock ${label} during randomize`}
          title={locked ? 'Locked during randomize' : 'Lock color during randomize'}
          onClick={() => onToggleLock(roleKey)}
        >
          {locked ? <Lock size={11} aria-hidden="true" /> : <Unlock size={11} aria-hidden="true" />}
        </button>
        <label className="color-swatch-picker">
          <input type="color" value={value} aria-label={`${label} color picker`} onChange={(e) => onCommit(roleKey, e.target.value, mode, true)} />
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
          onFocus={() => { focusedRef.current = true; }}
          onChange={(e) => handleTextChange(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              const norm = normalizeHex(draft);
              if (norm) { setDraft(norm); setInvalid(false); onCommit(roleKey, norm, mode, false); }
            } else if (e.key === 'Escape') {
              setDraft(value); setInvalid(false);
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
  lockedRoles,
  onApplyPreset,
  onApplyArchetype,
  onToggleLockRole,
  onHighlightRole,
  onSetColor,
  onFixPair,
  onFixAll,
  onSyncAccents,
  onRandomize,
}: PaletteTabProps) {
  const [showApca, setShowApca] = useState(false);
  const roles = palettes[mode];
  const audit = auditPalette(roles, mode);
  const failing = audit.filter((item) => item.result.ratio < item.minRatio);
  const otherModeLabel = mode === 'light' ? 'Dark' : 'Light';
  const auditHeadingRef = useRef<HTMLHeadingElement | null>(null);

  return (
    <div className="inspector-section-stack">
      <section className="inspector-block">
        <h3 className="inspector-heading">Full-System Archetypes</h3>
        <div className="archetype-strip">
          {ARCHETYPES.map((arch) => (
            <button
              key={arch.id}
              type="button"
              className="archetype-btn"
              title={arch.description}
              onClick={() => onApplyArchetype(arch.id)}
            >
              {arch.label}
            </button>
          ))}
        </div>
      </section>

      <section className="inspector-block">
        <div className="inspector-block-head">
          <h3 className="inspector-heading">Flat Presets</h3>
          <button type="button" className="text-action-btn" onClick={onRandomize} title="Generate harmonious OKLCH palette (respects locked roles)">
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
          <h3 ref={auditHeadingRef} tabIndex={-1} className="inspector-heading focusable-heading">
            Audit ({mode})
          </h3>
          <div className="audit-head-actions">
            <button
              type="button"
              className={`text-action-btn ${showApca ? 'is-active' : ''}`}
              aria-pressed={showApca}
              onClick={() => setShowApca((v) => !v)}
              title="Switch badge display between WCAG 2.2 ratio and APCA Lc"
            >
              {showApca ? 'APCA' : 'WCAG'}
            </button>
            {failing.length > 0 && (
              <button
                type="button"
                className="text-action-btn is-warning"
                onClick={() => { onFixAll(); auditHeadingRef.current?.focus(); }}
              >
                <Wand2 size={12} aria-hidden="true" />
                <span>Fix all</span>
              </button>
            )}
          </div>
        </div>
        <div className="audit-list">
          {audit.map((item) => {
            const isPassing = item.result.ratio >= item.minRatio;
            return (
              <div key={item.id} className="audit-row">
                <div className="audit-pair">
                  <span className="audit-preview-chip" style={{ backgroundColor: item.bg, color: item.fg }} aria-hidden="true">Aa</span>
                  <span className="audit-label">{item.label}</span>
                </div>
                <div className="audit-actions">
                  <ContrastBadge result={item.result} showApca={showApca} />
                  {!isPassing && (
                    <button
                      type="button"
                      className="audit-fix-btn"
                      onClick={() => { onFixPair(item.fgKey, item.bgKey, item.minRatio); auditHeadingRef.current?.focus(); }}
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
          <button type="button" className="text-action-btn" onClick={onSyncAccents} title={`Derive matching primary & accent tones for ${otherModeLabel} mode`}>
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
                  locked={Boolean(lockedRoles[meta.key])}
                  onToggleLock={onToggleLockRole}
                  onHighlight={onHighlightRole}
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
