import { useState } from 'react';
import {
  Bookmark,
  Check,
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Bell,
  Copy,
  Sparkles,
  Terminal,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { COLOR_ROLE_META, type DesignSystemState, type ThemeMode } from '../../types/tokens';
import { auditPalette, formatRatio } from '../../lib/color';
import { computeSpacingScale, computeTypeRamp } from '../../lib/scale';
import { getFontOption } from '../../data/fonts';
import { sanitizeSystemName } from '../../lib/sanitize';

interface FoundationsSceneProps {
  state: DesignSystemState;
  mode: ThemeMode;
  onCopyHex: (hex: string, label: string) => void;
}

const SPARKLINE_VALUES = [38, 54, 46, 72, 61, 88, 79, 95, 74, 86];

const ACTIVITY_ITEMS = [
  { id: '1', initials: 'NK', name: 'Nora Lindholm', action: 'updated surface contrast tokens', time: '2m ago', status: 'Merged', tone: 'success' as const },
  { id: '2', initials: 'DM', name: 'Devon Morales', action: 'exported DESIGN.md to repo root', time: '18m ago', status: 'Spec', tone: 'accent' as const },
  { id: '3', initials: 'SY', name: 'Sora Takahashi', action: 'flagged low contrast on warning pill', time: '1h ago', status: 'Review', tone: 'warning' as const },
];

export function FoundationsScene({ state, mode, onCopyHex }: FoundationsSceneProps) {
  const [bookmarked, setBookmarked] = useState(false);
  const [segment, setSegment] = useState<'monthly' | 'annual'>('annual');
  const [notify, setNotify] = useState(true);
  const [strictTokens, setStrictTokens] = useState(true);
  const [email, setEmail] = useState('design@kikku.me');
  const [role, setRole] = useState('design-engineer');
  const roles = state.palettes[mode];
  const ramp = computeTypeRamp(state);
  const spacing = computeSpacingScale(state.shape.spacingBase);
  const displayFont = getFontOption(state.typography.displayFont);
  const audit = auditPalette(roles, mode);
  const minRatio = Math.min(...audit.map((a) => a.result.ratio));
  const passCount = audit.filter((a) => a.result.ratio >= a.minRatio).length;
  const maxSpace = spacing['2xl'];

  return (
    <div className="sc-grid">
      <article className="sc-card sc-hero" data-tok-role="surface">
        <div className="sc-card-top">
          <span className="sc-pill sc-pill-accent" data-tok-role="accent">
            <Sparkles size={12} aria-hidden="true" />
            <span>Design Spec v2</span>
          </span>
          <button
            type="button"
            className={`sc-icon-toggle ${bookmarked ? 'is-active' : ''}`}
            aria-pressed={bookmarked}
            aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark preview card'}
            onClick={() => setBookmarked((b) => !b)}
          >
            <Bookmark size={15} fill={bookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        </div>

        <h1 className="sc-h1">{sanitizeSystemName(state.name)}</h1>
        <p className="sc-body sc-muted">
          Ship consistent interfaces across humans and AI coding agents. Every border radius,
          surface step, motion curve, and type ratio shown here compiles directly into{' '}
          <code className="sc-code">tokens.css</code>, <code className="sc-code">globals.css</code>, and{' '}
          <code className="sc-code">DESIGN.md</code>.
        </p>

        <div className="sc-btn-row">
          <button type="button" className="sc-btn sc-btn-primary" data-tok-role="primary">
            Publish Spec
          </button>
          <button type="button" className="sc-btn sc-btn-secondary">
            Preview Diff
          </button>
          <button type="button" className="sc-btn sc-btn-ghost">
            <Terminal size={14} aria-hidden="true" />
            <span>CLI Docs</span>
          </button>
        </div>
      </article>

      <article className="sc-card sc-pricing" data-tok-role="surface">
        <div className="sc-card-top">
          <h2 className="sc-h3 sc-label-head">Studio Plan</h2>
          <div className="sc-segment" role="group" aria-label="Billing interval">
            <button type="button" className={segment === 'monthly' ? 'is-active' : ''} aria-pressed={segment === 'monthly'} onClick={() => setSegment('monthly')}>
              Mo
            </button>
            <button type="button" className={segment === 'annual' ? 'is-active' : ''} aria-pressed={segment === 'annual'} onClick={() => setSegment('annual')}>
              Yr
            </button>
          </div>
        </div>

        <div className="sc-price-row">
          <span className="sc-price">{segment === 'annual' ? '$24' : '$29'}</span>
          <span className="sc-small sc-muted">/ seat · billed {segment}</span>
        </div>

        <ul className="sc-checklist">
          <li><span className="sc-check-dot" aria-hidden="true"><Check size={11} strokeWidth={3} /></span><span>Dual-mode OKLCH palettes &amp; scales</span></li>
          <li><span className="sc-check-dot" aria-hidden="true"><Check size={11} strokeWidth={3} /></span><span>WCAG 2.2 &amp; APCA contrast guardrails</span></li>
          <li><span className="sc-check-dot" aria-hidden="true"><Check size={11} strokeWidth={3} /></span><span>DESIGN.md v2, shadcn/ui &amp; Tailwind v4</span></li>
        </ul>

        <button type="button" className="sc-btn sc-btn-primary sc-btn-block" data-tok-role="primary">
          Start with {segment === 'annual' ? 'Annual' : 'Monthly'}
        </button>
      </article>

      <div className="sc-kpi-row">
        <article className="sc-card sc-kpi" data-tok-role="surface">
          <div className="sc-kpi-head">
            <span className="sc-small sc-muted">Audit Pass Rate</span>
            <span className={`sc-pill ${passCount === audit.length ? 'sc-pill-success' : 'sc-pill-warning'}`}>
              <ArrowUpRight size={11} aria-hidden="true" />
              <span>{passCount}/{audit.length}</span>
            </span>
          </div>
          <div className="sc-kpi-value">{Math.round((passCount / audit.length) * 100)}%</div>
          <div className="sc-bars" aria-hidden="true">
            {SPARKLINE_VALUES.map((val, i) => (
              <span key={i} className={`sc-bar ${i >= 7 ? 'is-accent' : ''}`} style={{ height: `${val}%` }} />
            ))}
          </div>
        </article>

        <article className="sc-card sc-kpi" data-tok-role="surface">
          <div className="sc-kpi-head">
            <span className="sc-small sc-muted">Style Drift Alerts</span>
            <span className="sc-pill sc-pill-danger">
              <ArrowDownRight size={11} aria-hidden="true" />
              <span>-38%</span>
            </span>
          </div>
          <div className="sc-kpi-value">04</div>
          <p className="sc-small sc-muted">
            Raw hex literals caught before merge using <code className="sc-code">DESIGN.md</code>.
          </p>
        </article>

        <article className="sc-card sc-kpi" data-tok-role="surface">
          <div className="sc-kpi-head">
            <span className="sc-small sc-muted">Lowest Ratio</span>
            <span className="sc-pill sc-pill-warning">
              <ShieldCheck size={11} aria-hidden="true" />
              <span>Live</span>
            </span>
          </div>
          <div className="sc-kpi-value">{formatRatio(minRatio)}</div>
          <p className="sc-small sc-muted">
            Weakest audited pair in {mode === 'light' ? 'Day' : 'Night'} mode.
          </p>
        </article>
      </div>

      <article className="sc-card sc-form-card" data-tok-role="surface">
        <div className="sc-card-top">
          <h2 className="sc-h3">Workspace Controls</h2>
          <span className="sc-pill sc-pill-neutral">Interactive</span>
        </div>

        <div className="sc-field">
          <label htmlFor={`sc-email-${mode}`} className="sc-label">Maintainer email</label>
          <input id={`sc-email-${mode}`} type="email" className="sc-input" data-tok-role="surfaceAlt" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@kikku.me" />
        </div>

        <div className="sc-field">
          <label htmlFor={`sc-role-${mode}`} className="sc-label">Primary consumer</label>
          <select id={`sc-role-${mode}`} className="sc-input" data-tok-role="surfaceAlt" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="design-engineer">Design Engineer</option>
            <option value="ai-agent">AI Coding Agent</option>
            <option value="frontend-team">Frontend Platform Team</option>
          </select>
        </div>

        <div className="sc-control-row">
          <label htmlFor={`sc-strict-${mode}`} className="sc-checkbox-label">
            <input id={`sc-strict-${mode}`} type="checkbox" checked={strictTokens} onChange={(e) => setStrictTokens(e.target.checked)} />
            <span>Reject unmapped hex values</span>
          </label>
        </div>

        <div className="sc-switch-row">
          <span id={`sc-notify-${mode}`} className="sc-small">
            <Bell size={13} aria-hidden="true" className="sc-inline-icon" />
            Contrast regression notices
          </span>
          <button type="button" role="switch" aria-checked={notify} aria-labelledby={`sc-notify-${mode}`} className={`sc-switch ${notify ? 'is-on' : ''}`} onClick={() => setNotify((v) => !v)}>
            <span className="sc-switch-thumb" />
          </button>
        </div>

        <div className="sc-alerts-stack">
          <div className="sc-alert sc-alert-success" role="note" data-tok-role="success">
            <CheckCircle2 size={14} aria-hidden="true" />
            <span>Success banner using semantic success token.</span>
          </div>
          <div className="sc-alert sc-alert-warning" role="note" data-tok-role="warning">
            <AlertTriangle size={14} aria-hidden="true" />
            <span>Warning banner using semantic warning token.</span>
          </div>
          <div className="sc-alert sc-alert-danger" role="note" data-tok-role="danger">
            <AlertCircle size={14} aria-hidden="true" />
            <span>Danger banner using semantic danger token.</span>
          </div>
        </div>

        <div className="sc-btn-row">
          <button type="button" className="sc-btn sc-btn-primary">Save Rules</button>
          <button type="button" className="sc-btn sc-btn-secondary" disabled>Disabled</button>
        </div>
      </article>

      <article className="sc-card sc-activity" data-tok-role="surface">
        <div className="sc-card-top">
          <h2 className="sc-h3">Recent Spec Activity</h2>
          <span className="sc-small sc-muted">
            <Clock size={12} aria-hidden="true" className="sc-inline-icon" />
            Live
          </span>
        </div>

        <ul className="sc-feed">
          {ACTIVITY_ITEMS.map((item) => (
            <li key={item.id} className="sc-feed-item">
              <span className={`sc-avatar sc-avatar-${item.tone}`} aria-hidden="true">{item.initials}</span>
              <div className="sc-feed-body">
                <div className="sc-feed-line">
                  <strong className="sc-feed-name">{item.name}</strong>{' '}
                  <span className="sc-muted">{item.action}</span>
                </div>
                <div className="sc-feed-meta">
                  <span className="sc-small sc-muted">{item.time}</span>
                  <span className={`sc-pill sc-pill-${item.tone}`}>{item.status}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </article>

      <article className="sc-card sc-specimen" data-tok-role="surface">
        <div className="sc-card-top">
          <h2 className="sc-h3">Token Specimen</h2>
          <span className="sc-code">{displayFont.label}</span>
        </div>

        <div className="sc-ramp">
          {ramp.map((step) => (
            <div key={step.key} className="sc-ramp-row">
              <span className="sc-ramp-meta">{step.key} · {step.sizePx}px</span>
              <span
                className={`sc-ramp-sample sc-ramp-${step.key}`}
                style={{
                  fontSize: `${step.sizePx}px`,
                  fontWeight: step.weight,
                  letterSpacing: step.tracking,
                }}
              >
                {step.key === 'h1'
                  ? 'Clear hierarchy.'
                  : step.key === 'h2'
                    ? 'Flat tokens that scale'
                    : step.key === 'h3'
                      ? 'Predictable spacing rhythm'
                      : step.key === 'body'
                        ? 'Legible copy calibrated across Day and Night themes.'
                        : step.key === 'small'
                          ? 'Metadata · 12:40 UTC · v2.0.0'
                          : '--color-primary: var(--primary);'}
              </span>
            </div>
          ))}
        </div>

        <div className="sc-specimen-subgrid">
          <div>
            <h3 className="sc-subhead">Spacing Scale</h3>
            <div className="sc-space-bars">
              {Object.entries(spacing).map(([key, px]) => (
                <div key={key} className="sc-space-bar-row">
                  <span className="sc-code">{key}</span>
                  <div className="sc-space-bar-track">
                    <span className="sc-space-bar" style={{ width: `${(px / maxSpace) * 100}%` }} />
                  </div>
                  <span className="sc-small sc-muted">{px}px</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="sc-subhead">Palette Swatches (click to copy)</h3>
            <div className="sc-swatch-grid">
              {COLOR_ROLE_META.map((meta) => {
                const hex = roles[meta.key];
                return (
                  <button
                    key={meta.key}
                    type="button"
                    className="sc-swatch-btn"
                    title={`Copy ${meta.label} (${hex})`}
                    onClick={() => onCopyHex(hex, meta.label)}
                  >
                    <span className="sc-swatch-chip" style={{ backgroundColor: hex }} />
                    <span className="sc-swatch-text">
                      <span className="sc-swatch-name">{meta.cssName}</span>
                      <span className="sc-swatch-hex">{hex} <Copy size={9} aria-hidden="true" /></span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
