import { Lock, Unlock } from 'lucide-react';
import {
  ALLOWED_MOTION_PRESETS,
  BOUNDS,
  type BorderStyle,
  type ElevationMode,
  type MotionPreset,
  type RadiusConfig,
  type ShapeConfig,
  type SpacingBase,
} from '../types/tokens';

interface ShapeTabProps {
  shape: ShapeConfig;
  onSetRadius: (partial: Partial<RadiusConfig>, coalesceKey?: string) => void;
  onSetShape: (partial: Partial<Omit<ShapeConfig, 'radius'>>, coalesceKey?: string) => void;
}

const RADIUS_PRESETS: ReadonlyArray<{ label: string; md: number; full: number }> = [
  { label: 'Sharp', md: 0, full: 0 },
  { label: 'Crisp', md: 4, full: 9999 },
  { label: 'Soft', md: 8, full: 9999 },
  { label: 'Round', md: 14, full: 9999 },
  { label: 'Pill', md: 22, full: 9999 },
];

const BORDER_STYLES: ReadonlyArray<{ id: BorderStyle; label: string; hint: string }> = [
  { id: 'hairline', label: 'Hairline', hint: 'Clean 1px solid outline' },
  { id: 'hard-offset', label: 'Offset', hint: 'Flat neo-editorial edge' },
  { id: 'borderless', label: 'None', hint: 'Surface step separation' },
];

const ELEVATIONS: ReadonlyArray<{ id: ElevationMode; label: string }> = [
  { id: 'none', label: 'Flat' },
  { id: 'hard-offset', label: 'Hard' },
  { id: 'subtle', label: 'Subtle' },
];

const SPACING_BASES: readonly SpacingBase[] = [4, 6, 8];

export function ShapeTab({ shape, onSetRadius, onSetShape }: ShapeTabProps) {
  const { radius } = shape;

  return (
    <div className="inspector-section-stack">
      <section className="inspector-block">
        <div className="inspector-block-head">
          <h3 className="inspector-heading">Border Radius</h3>
          <button
            type="button"
            className={`text-action-btn ${radius.linked ? 'is-active' : ''}`}
            aria-pressed={radius.linked}
            onClick={() => onSetRadius({ linked: !radius.linked })}
            title={radius.linked ? 'Unlink radius tokens' : 'Lock proportional ratio to md'}
          >
            {radius.linked ? <Lock size={12} aria-hidden="true" /> : <Unlock size={12} aria-hidden="true" />}
            <span>{radius.linked ? 'Linked' : 'Custom'}</span>
          </button>
        </div>

        <div className="chip-row" role="group" aria-label="Border radius presets">
          {RADIUS_PRESETS.map((preset) => {
            const isSelected =
              radius.md === preset.md &&
              radius.linked &&
              (preset.md === 0 ? radius.full === 0 : radius.full > 0);
            return (
              <button
                key={preset.label}
                type="button"
                className={`studio-chip ${isSelected ? 'is-selected' : ''}`}
                aria-pressed={isSelected}
                onClick={() =>
                  onSetRadius({
                    md: preset.md,
                    full: preset.full,
                    linked: true,
                  })
                }
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="slider-field">
          <div className="slider-head">
            <label htmlFor="radius-md-slider">Base (<code>radius-md</code>)</label>
            <span className="slider-value">{radius.md}px</span>
          </div>
          <input
            id="radius-md-slider"
            type="range"
            min={BOUNDS.radiusMin}
            max={BOUNDS.radiusMax}
            step={1}
            value={radius.md}
            onChange={(e) => onSetRadius({ md: Number(e.target.value) }, 'radius-md')}
          />
        </div>

        <div className="slider-grid-2">
          <div className="slider-field">
            <div className="slider-head">
              <label htmlFor="radius-sm-slider">Small (<code>sm</code>)</label>
              <span className="slider-value">{radius.sm}px</span>
            </div>
            <input
              id="radius-sm-slider"
              type="range"
              min={BOUNDS.radiusMin}
              max={BOUNDS.radiusMax}
              step={1}
              value={radius.sm}
              disabled={radius.linked}
              onChange={(e) => onSetRadius({ sm: Number(e.target.value), linked: false }, 'radius-sm')}
            />
          </div>
          <div className="slider-field">
            <div className="slider-head">
              <label htmlFor="radius-lg-slider">Large (<code>lg</code>)</label>
              <span className="slider-value">{radius.lg}px</span>
            </div>
            <input
              id="radius-lg-slider"
              type="range"
              min={BOUNDS.radiusMin}
              max={BOUNDS.radiusMax}
              step={1}
              value={radius.lg}
              disabled={radius.linked}
              onChange={(e) => onSetRadius({ lg: Number(e.target.value), linked: false }, 'radius-lg')}
            />
          </div>
        </div>

        <div className="radius-preview-strip" aria-hidden="true">
          <div className="radius-preview-box" style={{ borderRadius: `${radius.sm}px` }}>sm</div>
          <div className="radius-preview-box" style={{ borderRadius: `${radius.md}px` }}>md</div>
          <div className="radius-preview-box" style={{ borderRadius: `${radius.lg}px` }}>lg</div>
          <div className="radius-preview-box" style={{ borderRadius: `${radius.full}px` }}>full</div>
        </div>

        <div className="checkbox-row">
          <input
            id="radius-full-toggle"
            type="checkbox"
            checked={radius.full > 0}
            onChange={(e) => onSetRadius({ full: e.target.checked ? 9999 : 0 })}
          />
          <label htmlFor="radius-full-toggle">Pill badges &amp; avatars (<code>9999px</code>)</label>
        </div>
      </section>

      <section className="inspector-block">
        <h3 className="inspector-heading">Borders & Elevation</h3>
        <div className="segmented-grid-3" role="group" aria-label="Border style">
          {BORDER_STYLES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`studio-chip ${shape.borderStyle === item.id ? 'is-selected' : ''}`}
              aria-pressed={shape.borderStyle === item.id}
              title={item.hint}
              onClick={() => onSetShape({ borderStyle: item.id })}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="slider-field">
          <div className="slider-head">
            <label htmlFor="border-width-slider">Border Width</label>
            <span className="slider-value">
              {shape.borderStyle === 'borderless' ? '0px (none)' : `${shape.borderWidth}px`}
            </span>
          </div>
          <input
            id="border-width-slider"
            type="range"
            min={BOUNDS.borderWidthMin}
            max={BOUNDS.borderWidthMax}
            step={0.5}
            value={shape.borderWidth}
            disabled={shape.borderStyle === 'borderless'}
            onChange={(e) => onSetShape({ borderWidth: Number(e.target.value) }, 'border-width')}
          />
        </div>

        <div className="field-label-small">Shadow / Elevation Mode</div>
        <div className="segmented-grid-3" role="group" aria-label="Elevation mode">
          {ELEVATIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`studio-chip ${shape.elevation === item.id ? 'is-selected' : ''}`}
              aria-pressed={shape.elevation === item.id}
              onClick={() => onSetShape({ elevation: item.id })}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <section className="inspector-block">
        <h3 className="inspector-heading">Spacing Density</h3>
        <div className="segmented-grid-3" role="group" aria-label="Base spacing unit">
          {SPACING_BASES.map((unit) => (
            <button
              key={unit}
              type="button"
              className={`studio-chip ${shape.spacingBase === unit ? 'is-selected' : ''}`}
              aria-pressed={shape.spacingBase === unit}
              onClick={() => onSetShape({ spacingBase: unit })}
            >
              {unit}px base
            </button>
          ))}
        </div>
        <div className="spacing-summary">
          <span>xs:{shape.spacingBase}</span>
          <span>md:{shape.spacingBase * 4}</span>
          <span>xl:{shape.spacingBase * 8}</span>
          <span>2xl:{shape.spacingBase * 12}</span>
        </div>
      </section>

      <section className="inspector-block">
        <h3 className="inspector-heading">Motion Timing</h3>
        <div className="segmented-grid-3" role="group" aria-label="Motion curve preset">
          {ALLOWED_MOTION_PRESETS.map((m: MotionPreset) => (
            <button
              key={m}
              type="button"
              className={`studio-chip ${(shape.motion ?? 'standard') === m ? 'is-selected' : ''}`}
              aria-pressed={(shape.motion ?? 'standard') === m}
              onClick={() => onSetShape({ motion: m })}
            >
              {m[0]!.toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
