import { Loader2, AlertCircle, CheckCircle2, AlertTriangle, Info } from 'lucide-react';

export function StatesScene({ mode = 'light' }: { mode?: string }) {
  return (
    <div className="states-grid">
      <section className="sc-card" data-tok-role="surface">
        <h2 className="sc-h3">Button State Matrix</h2>
        <p className="sc-small sc-muted">Inspect real derived hover/active colors, focus outlines, disabled, and loading states.</p>
        <div className="states-matrix">
          <div className="states-head">Variant</div>
          <div className="states-head">Default</div>
          <div className="states-head">Hover</div>
          <div className="states-head">Active</div>
          <div className="states-head">Focus</div>
          <div className="states-head">Disabled / Load</div>

          <div className="sc-small sc-muted">Primary</div>
          <button type="button" className="sc-btn sc-btn-primary">Action</button>
          <button type="button" className="sc-btn sc-btn-primary is-sim-hover">Hover</button>
          <button type="button" className="sc-btn sc-btn-primary is-sim-active">Active</button>
          <button type="button" className="sc-btn sc-btn-primary is-sim-focus">Focus</button>
          <button type="button" className="sc-btn sc-btn-primary" disabled>
            <Loader2 size={13} aria-hidden="true" className="states-spin" />
            <span>Saving</span>
          </button>

          <div className="sc-small sc-muted">Secondary</div>
          <button type="button" className="sc-btn sc-btn-secondary">Action</button>
          <button type="button" className="sc-btn sc-btn-secondary is-sim-hover">Hover</button>
          <button type="button" className="sc-btn sc-btn-secondary is-sim-active">Active</button>
          <button type="button" className="sc-btn sc-btn-secondary is-sim-focus">Focus</button>
          <button type="button" className="sc-btn sc-btn-secondary" disabled>Disabled</button>

          <div className="sc-small sc-muted">Ghost</div>
          <button type="button" className="sc-btn sc-btn-ghost">Action</button>
          <button type="button" className="sc-btn sc-btn-ghost is-sim-hover">Hover</button>
          <button type="button" className="sc-btn sc-btn-ghost is-sim-active">Active</button>
          <button type="button" className="sc-btn sc-btn-ghost is-sim-focus">Focus</button>
          <button type="button" className="sc-btn sc-btn-ghost" disabled>Disabled</button>
        </div>
      </section>

      <section className="sc-card" data-tok-role="surface">
        <h2 className="sc-h3">Input &amp; Validation States</h2>
        <div className="states-inputs-grid">
          <div className="sc-field">
            <label htmlFor={`st-def-${mode}`} className="sc-label">Default</label>
            <input id={`st-def-${mode}`} className="sc-input" readOnly value="tokens.css" />
            <span className="sc-small sc-muted">Helper copy using muted text token.</span>
          </div>
          <div className="sc-field">
            <label htmlFor={`st-foc-${mode}`} className="sc-label">Focused</label>
            <input id={`st-foc-${mode}`} className="sc-input is-sim-focus" readOnly value="DESIGN.md" />
            <span className="sc-small sc-muted">Uses solid focus-ring token.</span>
          </div>
          <div className="sc-field">
            <label htmlFor={`st-err-${mode}`} className="sc-label">Error</label>
            <input id={`st-err-${mode}`} className="sc-input is-sim-error" readOnly value="#zzzzzz" />
            <span className="sc-small states-error-text">Invalid hex format — expected #rrggbb.</span>
          </div>
          <div className="sc-field">
            <label htmlFor={`st-dis-${mode}`} className="sc-label">Disabled</label>
            <input id={`st-dis-${mode}`} className="sc-input" disabled value="Read-only field" />
            <span className="sc-small sc-muted">Lowered opacity, non-interactive.</span>
          </div>
        </div>
      </section>

      <section className="sc-card" data-tok-role="surface">
        <h2 className="sc-h3">Semantic Alerts &amp; Badges</h2>
        <div className="sc-alerts-stack">
          <div className="sc-alert sc-alert-accent" role="note">
            <Info size={14} aria-hidden="true" />
            <span><strong>Info:</strong> Exported tokens include derived hover, active, and soft-tint variables.</span>
          </div>
          <div className="sc-alert sc-alert-success" role="note">
            <CheckCircle2 size={14} aria-hidden="true" />
            <span><strong>Pass:</strong> All foreground/background pairs meet target contrast ratios.</span>
          </div>
          <div className="sc-alert sc-alert-warning" role="note">
            <AlertTriangle size={14} aria-hidden="true" />
            <span><strong>Warning:</strong> Selected display font does not ship weight 800 natively.</span>
          </div>
          <div className="sc-alert sc-alert-danger" role="note">
            <AlertCircle size={14} aria-hidden="true" />
            <span><strong>Error:</strong> 4 hardcoded hex literals detected in pasted component code.</span>
          </div>
        </div>
        <div className="sc-btn-row">
          <span className="sc-pill sc-pill-neutral">Neutral</span>
          <span className="sc-pill sc-pill-accent">Accent</span>
          <span className="sc-pill sc-pill-success">Success</span>
          <span className="sc-pill sc-pill-warning">Warning</span>
          <span className="sc-pill sc-pill-danger">Danger</span>
        </div>
      </section>
    </div>
  );
}
