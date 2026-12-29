import { useState } from 'react';
import {
  Bookmark,
  Check,
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle,
  Bell,
  Copy,
  Sparkles,
  Terminal,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { COLOR_ROLE_META, type DesignSystemState } from '../types/tokens';
import { computeSpacingScale, computeTypeRamp } from '../lib/scale';
import { getFontOption } from '../data/fonts';
import { sanitizeSystemName } from '../lib/sanitize';

interface SampleCardsProps {
  state: DesignSystemState;
  onCopyHex: (hex: string, label: string) => void;
}

const SPARKLINE_VALUES = [38, 54, 46, 72, 61, 88, 79, 95, 74, 86];

const ACTIVITY_ITEMS = [
  { id: '1', initials: 'NK', name: 'Nora Lindholm', action: 'updated surface contrast tokens', time: '2m ago', status: 'Merged', tone: 'success' as const },
  { id: '2', initials: 'DM', name: 'Devon Morales', action: 'exported DESIGN.md to repo root', time: '18m ago', status: 'Spec', tone: 'accent' as const },
  { id: '3', initials: 'SY', name: 'Sora Takahashi', action: 'flagged low contrast on warning pill', time: '1h ago', status: 'Review', tone: 'warning' as const },
];

export function SampleCards({ state, onCopyHex }: SampleCardsProps) {
  const [bookmarked, setBookmarked] = useState(false);
  const [segment, setSegment] = useState<'monthly' | 'annual'>('annual');
  const [notify, setNotify] = useState(true);
  const [strictTokens, setStrictTokens] = useState(true);
  const [email, setEmail] = useState('design@acme.dev');
  const [role, setRole] = useState('design-engineer');
  const roles = state.palettes[state.mode];
  const ramp = computeTypeRamp(state);
  const spacing = computeSpacingScale(state.shape.spacingBase);
  const displayFont = getFontOption(state.typography.displayFont);

  return (
    <div className="sc-grid">
      {/* 1. Feature / Hero Article Card */}
      <article className="sc-card sc-hero">
        <div className="sc-card-top">
          <span className="sc-pill sc-pill-accent">
            <Sparkles size={12} aria-hidden="true" />
            <span>Design Spec v1</span>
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
          flat surface step, and type ratio shown here compiles directly into{' '}
          <code className="sc-code">tokens.css</code> and{' '}
          <code className="sc-code">DESIGN.md</code>.
        </p>

        <div className="sc-btn-row">
          <button type="button" className="sc-btn sc-btn-primary">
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

      {/* 2. Pricing Tier Card */}
      <article className="sc-card sc-pricing">
        <div className="sc-card-top">
          <h2 className="sc-h3 sc-label-head">Studio Plan</h2>
          <div className="sc-segment" role="group" aria-label="Billing interval">
            <button
              type="button"
              className={segment === 'monthly' ? 'is-active' : ''}
              aria-pressed={segment === 'monthly'}
              onClick={() => setSegment('monthly')}
            >
              Mo
            </button>
            <button
              type="button"
              className={segment === 'annual' ? 'is-active' : ''}
              aria-pressed={segment === 'annual'}
              onClick={() => setSegment('annual')}
            >
              Yr
            </button>
          </div>
        </div>

        <div className="sc-price-row">
          <span className="sc-price">{segment === 'annual' ? '$24' : '$29'}</span>
          <span className="sc-small sc-muted">/ seat · billed {segment}</span>
        </div>

        <ul className="sc-checklist">
          <li>
            <span className="sc-check-dot" aria-hidden="true">
              <Check size={11} strokeWidth={3} />
            </span>
            <span>Unlimited dual-mode token presets</span>
          </li>
          <li>
            <span className="sc-check-dot" aria-hidden="true">
              <Check size={11} strokeWidth={3} />
            </span>
            <span>Automated WCAG contrast guardrails</span>
          </li>
          <li>
            <span className="sc-check-dot" aria-hidden="true">
              <Check size={11} strokeWidth={3} />
            </span>
            <span>AI-ready DESIGN.md &amp; Tailwind v4 export</span>
          </li>
        </ul>

        <button type="button" className="sc-btn sc-btn-primary sc-btn-block">
          Start with {segment === 'annual' ? 'Annual' : 'Monthly'}
        </button>
      </article>

      {/* 3. KPI Metric Tiles */}
      <div className="sc-kpi-row">
        <article className="sc-card sc-kpi">
          <div className="sc-kpi-head">
            <span className="sc-small sc-muted">Token Coverage</span>
            <span className="sc-pill sc-pill-success">
              <ArrowUpRight size={11} aria-hidden="true" />
              <span>+12.4%</span>
            </span>
          </div>
          <div className="sc-kpi-value">98.4%</div>
          <div className="sc-bars" aria-hidden="true">
            {SPARKLINE_VALUES.map((val, i) => (
              <span
                key={i}
                className={`sc-bar ${i >= 7 ? 'is-accent' : ''}`}
                style={{ height: `${val}%` }}
              />
            ))}
          </div>
        </article>

        <article className="sc-card sc-kpi">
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

        <article className="sc-card sc-kpi">
          <div className="sc-kpi-head">
            <span className="sc-small sc-muted">Accessibility Gate</span>
            <span className="sc-pill sc-pill-warning">
              <ShieldCheck size={11} aria-hidden="true" />
              <span>AA Target</span>
            </span>
          </div>
          <div className="sc-kpi-value">4.5:1</div>
          <p className="sc-small sc-muted">
            Live luminance verification across both Day and Night palettes.
          </p>
        </article>
      </div>

      {/* 4. Interactive Form & Controls Card */}
      <article className="sc-card sc-form-card">
        <div className="sc-card-top">
          <h2 className="sc-h3">Workspace Controls</h2>
          <span className="sc-pill sc-pill-neutral">Interactive</span>
        </div>

        <div className="sc-field">
          <label htmlFor="sc-email-input" className="sc-label">
            Maintainer email
          </label>
          <input
            id="sc-email-input"
            type="email"
            className="sc-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
          />
        </div>

        <div className="sc-field">
          <label htmlFor="sc-role-select" className="sc-label">
            Primary consumer
          </label>
          <select
            id="sc-role-select"
            className="sc-input"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="design-engineer">Design Engineer</option>
            <option value="ai-agent">AI Coding Agent</option>
            <option value="frontend-team">Frontend Platform Team</option>
          </select>
        </div>

        <div className="sc-control-row">
          <label htmlFor="sc-strict-check" className="sc-checkbox-label">
            <input
              id="sc-strict-check"
              type="checkbox"
              checked={strictTokens}
              onChange={(e) => setStrictTokens(e.target.checked)}
            />
            <span>Reject unmapped hex values</span>
          </label>
        </div>

        <div className="sc-switch-row">
          <span id="sc-notify-label" className="sc-small">
            <Bell size={13} aria-hidden="true" className="sc-inline-icon" />
            Contrast regression notices
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={notify}
            aria-labelledby="sc-notify-label"
            className={`sc-switch ${notify ? 'is-on' : ''}`}
            onClick={() => setNotify((v) => !v)}
          >
            <span className="sc-switch-thumb" />
          </button>
        </div>

        <div className="sc-alert sc-alert-danger" role="note">
          <AlertCircle size={15} aria-hidden="true" />
          <span>Example destructive banner rendered with your semantic danger token.</span>
        </div>

        <div className="sc-btn-row">
          <button type="button" className="sc-btn sc-btn-primary">
            Save Rules
          </button>
          <button type="button" className="sc-btn sc-btn-secondary" disabled>
            Disabled
          </button>
        </div>
      </article>

      {/* 5. Activity Feed Card */}
      <article className="sc-card sc-activity">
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
              <span className={`sc-avatar sc-avatar-${item.tone}`} aria-hidden="true">
                {item.initials}
              </span>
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

      {/* 6. Typography & Token Specimen Card */}
      <article className="sc-card sc-specimen">
        <div className="sc-card-top">
          <h2 className="sc-h3">Token Specimen</h2>
          <span className="sc-code">{displayFont.label}</span>
        </div>

        <div className="sc-ramp">
          {ramp.slice(0, 5).map((step) => (
            <div key={step.key} className="sc-ramp-row">
              <span className="sc-ramp-meta">{step.key} · {step.sizePx}px</span>
              <span
                className={`sc-ramp-sample sc-ramp-${step.key}`}
                style={{
                  fontSize: `${Math.min(step.sizePx, 32)}px`,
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
                        : 'Metadata · 12:40 UTC · v1.0.0'}
              </span>
            </div>
          ))}
        </div>

        <div className="sc-specimen-subgrid">
          <div>
            <h3 className="sc-subhead">Spacing Scale</h3>
            <div className="sc-space-bars">
              {Object.entries(spacing).slice(0, 5).map(([key, px]) => (
                <div key={key} className="sc-space-bar-row">
                  <span className="sc-code">{key}</span>
                  <span className="sc-space-bar" style={{ width: `${Math.min(px * 2.2, 120)}px` }} />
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
                      <span className="sc-swatch-hex">
                        {hex} <Copy size={9} aria-hidden="true" />
                      </span>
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
