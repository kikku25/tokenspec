import { useState } from 'react';
import {
  Monitor,
  Tablet,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  Columns2,
  Maximize2,
  Minimize2,
  Eye,
  LayoutDashboard,
  LayoutGrid,
  MousePointerClick,
  BookOpen,
  SwatchBook,
} from 'lucide-react';
import type { DesignSystemState, SceneId, ThemeMode, VisionMode } from '../types/tokens';
import { auditPalette } from '../lib/color';
import { buildPreviewCssVars } from '../lib/scale';
import { DashboardScene } from './scenes/DashboardScene';
import { FoundationsScene } from './scenes/FoundationsScene';
import { StatesScene } from './scenes/StatesScene';
import { EditorialScene } from './scenes/EditorialScene';
import { ColorScaleScene } from './scenes/ColorScaleScene';

type ViewportSize = 'full' | 'tablet' | 'mobile';

interface PreviewStageProps {
  state: DesignSystemState;
  scene: SceneId;
  splitView: boolean;
  zenMode: boolean;
  highlightRole: string | null;
  onSceneChange: (scene: SceneId) => void;
  onToggleSplitView: () => void;
  onToggleZenMode: () => void;
  onCopyHex: (hex: string, label: string) => void;
  onInspectContrast: () => void;
}

const SCENES: ReadonlyArray<{ id: SceneId; label: string; Icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'foundations', label: 'Cards', Icon: LayoutGrid },
  { id: 'states', label: 'States', Icon: MousePointerClick },
  { id: 'editorial', label: 'Docs', Icon: BookOpen },
  { id: 'scales', label: 'Scales', Icon: SwatchBook },
];

const VIEWPORTS: ReadonlyArray<{ id: ViewportSize; label: string; Icon: typeof Monitor }> = [
  { id: 'full', label: 'Full width', Icon: Monitor },
  { id: 'tablet', label: 'Tablet (720px)', Icon: Tablet },
  { id: 'mobile', label: 'Mobile (390px)', Icon: Smartphone },
];

const VISION_OPTIONS: ReadonlyArray<{ id: VisionMode; label: string }> = [
  { id: 'none', label: 'Vision: Normal' },
  { id: 'protanopia', label: 'Protanopia' },
  { id: 'deuteranopia', label: 'Deuteranopia' },
  { id: 'tritanopia', label: 'Tritanopia' },
  { id: 'achromatopsia', label: 'Achromatopsia' },
];

function VisionSvgFilters() {
  return (
    <svg width="0" height="0" aria-hidden="true" className="vision-svg-defs">
      <defs>
        <filter id="cvd-protanopia" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0" />
        </filter>
        <filter id="cvd-deuteranopia" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0" />
        </filter>
        <filter id="cvd-tritanopia" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0" />
        </filter>
        <filter id="cvd-achromatopsia" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0 0 0 1 0" />
        </filter>
      </defs>
    </svg>
  );
}

function renderScene(scene: SceneId, state: DesignSystemState, mode: ThemeMode, onCopyHex: (hex: string, label: string) => void) {
  switch (scene) {
    case 'dashboard':
      return <DashboardScene state={{ ...state, mode }} />;
    case 'states':
      return <StatesScene mode={mode} />;
    case 'editorial':
      return <EditorialScene state={{ ...state, mode }} />;
    case 'scales':
      return <ColorScaleScene state={state} mode={mode} onCopyHex={onCopyHex} />;
    default:
      return <FoundationsScene state={state} mode={mode} onCopyHex={onCopyHex} />;
  }
}

export function PreviewStage({
  state,
  scene,
  splitView,
  zenMode,
  highlightRole,
  onSceneChange,
  onToggleSplitView,
  onToggleZenMode,
  onCopyHex,
  onInspectContrast,
}: PreviewStageProps) {
  const [viewport, setViewport] = useState<ViewportSize>('full');
  const [vision, setVision] = useState<VisionMode>('none');
  const audit = auditPalette(state.palettes[state.mode], state.mode);
  const passingCount = audit.filter((item) => item.result.ratio >= item.minRatio).length;
  const allPass = passingCount === audit.length;
  const visionFilter = vision === 'none' ? undefined : `url(#cvd-${vision})`;

  return (
    <main className="studio-stage" aria-label="Live component preview">
      <VisionSvgFilters />
      <div className="stage-toolbar">
        <div className="scene-switcher" role="tablist" aria-label="Preview scenes">
          {SCENES.map(({ id, label, Icon }) => {
            const active = scene === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`scene-btn ${active ? 'is-active' : ''}`}
                onClick={() => onSceneChange(id)}
              >
                <Icon size={13} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="stage-tools-right">
          <button
            type="button"
            className={`stage-audit-pill ${allPass ? 'is-pass' : 'is-warn'}`}
            onClick={onInspectContrast}
            title="Inspect WCAG & APCA contrast checks"
          >
            {allPass ? <CheckCircle2 size={13} aria-hidden="true" /> : <AlertTriangle size={13} aria-hidden="true" />}
            <span>{passingCount}/{audit.length}</span>
          </button>

          <label className="vision-select-wrap" aria-label="Color vision simulation">
            <Eye size={13} aria-hidden="true" />
            <select value={vision} onChange={(e) => setVision(e.target.value as VisionMode)}>
              {VISION_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>{opt.label}</option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className={`viewport-btn tool-bordered ${splitView ? 'is-active' : ''}`}
            aria-pressed={splitView}
            title="Side-by-side Day vs Night view"
            aria-label="Toggle Day and Night split view"
            onClick={onToggleSplitView}
          >
            <Columns2 size={14} aria-hidden="true" />
          </button>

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

          <button
            type="button"
            className={`viewport-btn tool-bordered hide-mobile ${zenMode ? 'is-active' : ''}`}
            aria-pressed={zenMode}
            title={zenMode ? 'Exit full-screen preview' : 'Full-screen preview'}
            aria-label={zenMode ? 'Exit full-screen preview' : 'Enter full-screen preview'}
            onClick={onToggleZenMode}
          >
            {zenMode ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div className="stage-scroll" style={{ filter: visionFilter }}>
        {splitView ? (
          <div className="split-preview-grid">
            {(['light', 'dark'] as const).map((m) => (
              <div key={m} className="split-pane">
                <div className="split-pane-label">{m === 'light' ? 'Day (Light)' : 'Night (Dark)'}</div>
                <div
                  className="preview-frame viewport-full"
                  data-preview-theme={m}
                  data-highlight-role={highlightRole ?? undefined}
                >
                  <div className="preview-scope" style={buildPreviewCssVars(state, m)}>
                    {renderScene(scene, state, m, onCopyHex)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            className={`preview-frame viewport-${viewport}`}
            data-preview-theme={state.mode}
            data-highlight-role={highlightRole ?? undefined}
          >
            <div className="preview-scope" style={buildPreviewCssVars(state)}>
              {renderScene(scene, state, state.mode, onCopyHex)}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
