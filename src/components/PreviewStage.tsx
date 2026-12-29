import { useState } from 'react';
import { Monitor, Tablet, Smartphone, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { DesignSystemState } from '../types/tokens';
import { auditPalette } from '../lib/color';
import { buildPreviewCssVars } from '../lib/scale';
import { SampleCards } from './SampleCards';

type ViewportSize = 'full' | 'tablet' | 'mobile';

interface PreviewStageProps {
  state: DesignSystemState;
  onCopyHex: (hex: string, label: string) => void;
  onInspectContrast: () => void;
}

const VIEWPORTS: ReadonlyArray<{ id: ViewportSize; label: string; Icon: typeof Monitor }> = [
  { id: 'full', label: 'Full width', Icon: Monitor },
  { id: 'tablet', label: 'Tablet (720px)', Icon: Tablet },
  { id: 'mobile', label: 'Mobile (390px)', Icon: Smartphone },
];

export function PreviewStage({ state, onCopyHex, onInspectContrast }: PreviewStageProps) {
  const [viewport, setViewport] = useState<ViewportSize>('full');
  const cssVars = buildPreviewCssVars(state);
  const audit = auditPalette(state.palettes[state.mode], state.mode);
  const passingCount = audit.filter((item) => item.result.ratio >= item.minRatio).length;
  const allPass = passingCount === audit.length;

  return (
    <main className="studio-stage" aria-label="Live component preview">
      <div className="stage-toolbar">
        <div className="stage-status">
          <span className="stage-mode-pill">
            {state.mode === 'light' ? 'Day Preview' : 'Night Preview'}
          </span>
          <button
            type="button"
            className={`stage-audit-pill ${allPass ? 'is-pass' : 'is-warn'}`}
            onClick={onInspectContrast}
          >
            {allPass ? (
              <CheckCircle2 size={13} aria-hidden="true" />
            ) : (
              <AlertTriangle size={13} aria-hidden="true" />
            )}
            <span>
              {passingCount}/{audit.length} checks pass
            </span>
          </button>
        </div>

        <div className="viewport-toggle" role="group" aria-label="Preview viewport width">
          {VIEWPORTS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`viewport-btn ${viewport === id ? 'is-active' : ''}`}
              aria-pressed={viewport === id}
              aria-label={label}
              title={label}
              onClick={() => setViewport(id)}
            >
              <Icon size={14} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      <div className="stage-scroll">
        <div
          className={`preview-frame viewport-${viewport}`}
          data-preview-theme={state.mode}
        >
          <div className="preview-scope" style={cssVars}>
            <SampleCards state={state} onCopyHex={onCopyHex} />
          </div>
        </div>
      </div>
    </main>
  );
}
