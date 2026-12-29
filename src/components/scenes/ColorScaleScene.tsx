import { useState } from 'react';
import type { DesignSystemState, ThemeMode } from '../../types/tokens';
import {
  RAMP_STEPS,
  formatApca,
  formatRatio,
  generateOklchScale,
  getApcaLc,
  getContrastRatio,
  pickReadableTextOn,
  type ChromaCurve,
} from '../../lib/color';

interface ColorScaleSceneProps {
  state: DesignSystemState;
  mode: ThemeMode;
  onCopyHex: (hex: string, label: string) => void;
}

export function ColorScaleScene({ state, mode, onCopyHex }: ColorScaleSceneProps) {
  const [curve, setCurve] = useState<ChromaCurve>('flat');
  const roles = state.palettes[mode];
  const scales = [
    { key: 'neutral', label: 'Neutral', seed: roles.textMuted },
    { key: 'primary', label: 'Primary', seed: roles.primary },
    { key: 'accent', label: 'Accent', seed: roles.accent },
    { key: 'success', label: 'Success', seed: roles.success },
    { key: 'warning', label: 'Warning', seed: roles.warning },
    { key: 'danger', label: 'Danger', seed: roles.danger },
  ];

  return (
    <div className="sc-card scales-card" data-tok-role="surface">
      <div className="sc-card-top">
        <div>
          <h2 className="sc-h3">OKLCH 50–950 Tonal Scales</h2>
          <p className="sc-small sc-muted">
            Perceptually uniform ramps derived from your {mode} palette. Click any swatch to copy hex.
          </p>
        </div>
        <div className="sc-segment" role="group" aria-label="Chroma curve">
          {(['muted', 'flat', 'vivid'] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={curve === c}
              className={curve === c ? 'is-active' : ''}
              onClick={() => setCurve(c)}
            >
              {c[0]!.toUpperCase() + c.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="scales-list">
        {scales.map(({ key, label, seed }) => {
          const ramp = generateOklchScale(seed, curve);
          return (
            <div key={key} className="scale-row">
              <div className="scale-row-label">
                <strong>{label}</strong>
                <span className="sc-small sc-muted">{seed}</span>
              </div>
              <div className="scale-stops">
                {RAMP_STEPS.map((step) => {
                  const hex = ramp[step];
                  const fg = pickReadableTextOn(hex);
                  const ratio = getContrastRatio(fg, hex);
                  const lc = getApcaLc(fg, hex);
                  return (
                    <button
                      key={step}
                      type="button"
                      className="scale-stop"
                      style={{ backgroundColor: hex, color: fg }}
                      onClick={() => onCopyHex(hex, `${label} ${step}`)}
                      title={`${label} ${step}: ${hex} (${formatRatio(ratio)} / ${formatApca(lc)})`}
                    >
                      <span className="scale-stop-num">{step}</span>
                      <span className="scale-stop-hex">{hex}</span>
                      <span className="scale-stop-meta">{formatApca(lc)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
