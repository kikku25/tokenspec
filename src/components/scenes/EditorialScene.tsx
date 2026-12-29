import { sanitizeSystemName } from '../../lib/sanitize';
import type { DesignSystemState } from '../../types/tokens';

interface EditorialSceneProps {
  state: DesignSystemState;
}

export function EditorialScene({ state }: EditorialSceneProps) {
  const name = sanitizeSystemName(state.name);
  const pfx = state.mode;
  return (
    <div className="ed-layout" data-tok-role="bg">
      <aside className="ed-toc sc-card" aria-label="Document sections" data-tok-role="surface">
        <h3 className="sc-subhead">On This Page</h3>
        <ul>
          <li><a href={`#ed-overview-${pfx}`} onClick={(e) => e.preventDefault()} className="is-active">Overview</a></li>
          <li><a href={`#ed-hierarchy-${pfx}`} onClick={(e) => e.preventDefault()}>Typography Hierarchy</a></li>
          <li><a href={`#ed-tokens-${pfx}`} onClick={(e) => e.preventDefault()}>Token Contracts</a></li>
          <li><a href={`#ed-guardrails-${pfx}`} onClick={(e) => e.preventDefault()}>Agent Guardrails</a></li>
        </ul>
      </aside>

      <article className="ed-article sc-card" data-tok-role="surface">
        <div className="ed-prose">
          <span className="sc-pill sc-pill-accent">Documentation Preview</span>
          <h1 id={`ed-overview-${pfx}`} className="sc-h1">{name} Specification</h1>
          <p className="sc-body sc-muted">
            Long-form prose reveals flaws immediately: cramped leading, harsh surface contrast, overly wide
            reading measures, or clashing monospace blocks. Tune line-height, measure (<code className="sc-code">{state.typography.measureCh ?? 65}ch</code>),
            and font pairing in the <strong>Type</strong> tab.
          </p>

          <h2 id={`ed-hierarchy-${pfx}`} className="ed-h2">Typography Hierarchy</h2>
          <p className="sc-body">
            Semantic tokens map intent rather than hue. AI coding agents read <code className="sc-code">DESIGN.md</code> once
            and reuse <code className="sc-code">var(--color-text)</code>, <code className="sc-code">var(--color-surface)</code>,
            and <code className="sc-code">var(--radius-md)</code> consistently across generated components.
          </p>

          <blockquote className="ed-quote">
            “Good design systems eliminate decisions that should never be made twice — for both humans and coding agents.”
          </blockquote>

          <div className="sc-alert sc-alert-accent" role="note">
            <span><strong>Tip:</strong> Switch between <em>Editorial</em>, <em>SaaS App</em>, and <em>DevTool</em> archetypes in the Palette/Shape inspector to test complete visual personalities.</span>
          </div>

          <h3 id={`ed-tokens-${pfx}`} className="sc-h3">Token Contracts</h3>
          <pre className="ed-code"><code>{`:root {
  --color-bg: ${state.palettes.light.bg};
  --color-surface: ${state.palettes.light.surface};
  --color-primary: ${state.palettes.light.primary};
  --radius-md: ${state.shape.radius.md}px;
  --measure: ${state.typography.measureCh ?? 65}ch;
}`}</code></pre>

          <h3 id={`ed-guardrails-${pfx}`} className="sc-h3">Scale Summary</h3>
          <table className="dash-table ed-table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Light</th>
                <th>Dark</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Canvas</td><td><code className="sc-code">{state.palettes.light.bg}</code></td><td><code className="sc-code">{state.palettes.dark.bg}</code></td></tr>
              <tr><td>Surface</td><td><code className="sc-code">{state.palettes.light.surface}</code></td><td><code className="sc-code">{state.palettes.dark.surface}</code></td></tr>
              <tr><td>Primary</td><td><code className="sc-code">{state.palettes.light.primary}</code></td><td><code className="sc-code">{state.palettes.dark.primary}</code></td></tr>
              <tr><td>Accent</td><td><code className="sc-code">{state.palettes.light.accent}</code></td><td><code className="sc-code">{state.palettes.dark.accent}</code></td></tr>
            </tbody>
          </table>
        </div>
      </article>
    </div>
  );
}
