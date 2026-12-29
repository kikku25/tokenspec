import {
  ALLOWED_SCALE_RATIOS,
  BOUNDS,
  type DesignSystemState,
  type FontId,
  type TypeScaleRatio,
  type TypographyConfig,
} from '../types/tokens';
import { FONT_OPTIONS, getFontOption } from '../data/fonts';
import { computeTypeRamp } from '../lib/scale';

interface TypographyTabProps {
  state: DesignSystemState;
  onSetTypography: (partial: Partial<TypographyConfig>, coalesceKey?: string) => void;
}

const SCALE_LABELS: Record<TypeScaleRatio, string> = {
  1.125: '1.125 · Major 2nd',
  1.2: '1.200 · Minor 3rd',
  1.25: '1.250 · Major 3rd',
  1.333: '1.333 · Perfect 4th',
  1.414: '1.414 · Augmented 4th',
  1.5: '1.500 · Perfect 5th',
};

const DISPLAY_FONTS = FONT_OPTIONS.filter((f) => f.category !== 'mono');
const BODY_FONTS = FONT_OPTIONS.filter((f) => f.category !== 'mono');
const MONO_FONTS = FONT_OPTIONS.filter((f) => f.category === 'mono');

export function TypographyTab({ state, onSetTypography }: TypographyTabProps) {
  const { typography } = state;
  const ramp = computeTypeRamp(state);
  const displayOption = getFontOption(typography.displayFont);
  const bodyOption = getFontOption(typography.bodyFont);
  const headingWeightMissing = !displayOption.weights.includes(typography.headingWeight);
  const bodyWeightMissing = !bodyOption.weights.includes(typography.bodyWeight);

  return (
    <div className="inspector-section-stack">
      <section className="inspector-block">
        <h3 className="inspector-heading">Font Families</h3>

        <div className="select-field">
          <label htmlFor="font-display">Display &amp; Headings</label>
          <select
            id="font-display"
            value={typography.displayFont}
            onChange={(e) => onSetTypography({ displayFont: e.target.value as FontId })}
          >
            {DISPLAY_FONTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label} ({f.category})
              </option>
            ))}
          </select>
        </div>

        <div className="select-field">
          <label htmlFor="font-body">Body Copy</label>
          <select
            id="font-body"
            value={typography.bodyFont}
            onChange={(e) => onSetTypography({ bodyFont: e.target.value as FontId })}
          >
            {BODY_FONTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label} ({f.category})
              </option>
            ))}
          </select>
        </div>

        <div className="select-field">
          <label htmlFor="font-mono">Monospace &amp; Data</label>
          <select
            id="font-mono"
            value={typography.monoFont}
            onChange={(e) => onSetTypography({ monoFont: e.target.value as FontId })}
          >
            {MONO_FONTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="inspector-block">
        <h3 className="inspector-heading">Scale &amp; Rhythm</h3>

        <div className="slider-field">
          <div className="slider-head">
            <label htmlFor="base-size-slider">Base Size</label>
            <span className="slider-value">{typography.baseSize}px</span>
          </div>
          <input
            id="base-size-slider"
            type="range"
            min={BOUNDS.baseSizeMin}
            max={BOUNDS.baseSizeMax}
            step={1}
            value={typography.baseSize}
            onChange={(e) => onSetTypography({ baseSize: Number(e.target.value) }, 'base-size')}
          />
        </div>

        <div className="select-field">
          <label htmlFor="scale-ratio-select">Modular Type Scale</label>
          <select
            id="scale-ratio-select"
            value={String(typography.scaleRatio)}
            onChange={(e) => onSetTypography({ scaleRatio: Number(e.target.value) as TypeScaleRatio })}
          >
            {ALLOWED_SCALE_RATIOS.map((r) => (
              <option key={r} value={String(r)}>
                {SCALE_LABELS[r]}
              </option>
            ))}
          </select>
        </div>

        <div className="slider-grid-2">
          <div className="slider-field">
            <div className="slider-head">
              <label htmlFor="heading-weight-slider">Heading Wt</label>
              <span className="slider-value">{typography.headingWeight}</span>
            </div>
            <input
              id="heading-weight-slider"
              type="range"
              min={BOUNDS.headingWeightMin}
              max={BOUNDS.headingWeightMax}
              step={100}
              value={typography.headingWeight}
              onChange={(e) =>
                onSetTypography({ headingWeight: Number(e.target.value) }, 'heading-weight')
              }
            />
          </div>
          <div className="slider-field">
            <div className="slider-head">
              <label htmlFor="body-weight-slider">Body Wt</label>
              <span className="slider-value">{typography.bodyWeight}</span>
            </div>
            <input
              id="body-weight-slider"
              type="range"
              min={BOUNDS.bodyWeightMin}
              max={BOUNDS.bodyWeightMax}
              step={100}
              value={typography.bodyWeight}
              onChange={(e) =>
                onSetTypography({ bodyWeight: Number(e.target.value) }, 'body-weight')
              }
            />
          </div>
        </div>

        {(headingWeightMissing || bodyWeightMissing) && (
          <p className="field-hint-warn" role="note">
            {headingWeightMissing && `${displayOption.label} does not ship weight ${typography.headingWeight} (ships ${displayOption.weights.join(', ')}). `}
            {bodyWeightMissing && `${bodyOption.label} does not ship weight ${typography.bodyWeight} (ships ${bodyOption.weights.join(', ')}).`}
          </p>
        )}

        <div className="slider-field">
          <div className="slider-head">
            <label htmlFor="line-height-slider">Line Height</label>
            <span className="slider-value">{typography.lineHeight.toFixed(2)}</span>
          </div>
          <input
            id="line-height-slider"
            type="range"
            min={BOUNDS.lineHeightMin}
            max={BOUNDS.lineHeightMax}
            step={0.05}
            value={typography.lineHeight}
            onChange={(e) => onSetTypography({ lineHeight: Number(e.target.value) }, 'line-height')}
          />
        </div>

        <div className="slider-field">
          <div className="slider-head">
            <label htmlFor="tracking-slider">Heading Tracking</label>
            <span className="slider-value">{typography.headingTracking.toFixed(3)}em</span>
          </div>
          <input
            id="tracking-slider"
            type="range"
            min={BOUNDS.trackingMin}
            max={BOUNDS.trackingMax}
            step={0.005}
            value={typography.headingTracking}
            onChange={(e) =>
              onSetTypography({ headingTracking: Number(e.target.value) }, 'heading-tracking')
            }
          />
        </div>

        <div className="slider-field">
          <div className="slider-head">
            <label htmlFor="measure-slider">Prose Measure</label>
            <span className="slider-value">{typography.measureCh ?? 65}ch</span>
          </div>
          <input
            id="measure-slider"
            type="range"
            min={BOUNDS.measureMin}
            max={BOUNDS.measureMax}
            step={1}
            value={typography.measureCh ?? 65}
            onChange={(e) =>
              onSetTypography({ measureCh: Number(e.target.value) }, 'measure-ch')
            }
          />
        </div>
      </section>

      <section className="inspector-block">
        <h3 className="inspector-heading">Computed Ramp</h3>
        <div className="ramp-readout">
          {ramp.map((step) => (
            <div key={step.key} className="ramp-readout-row">
              <span className="ramp-readout-key">{step.key}</span>
              <span className="ramp-readout-val">
                {step.sizeRem} · {step.sizePx}px · w{step.weight}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
