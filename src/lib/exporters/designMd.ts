import { COLOR_ROLE_META, type DesignSystemState } from '../../types/tokens';
import { getFontOption } from '../../data/fonts';
import { auditPalette, formatRatio } from '../color';
import {
  cssVarName,
  escapeMarkdownHeading,
  quoteYamlString,
  sanitizeSystemName,
  slugify,
} from '../sanitize';
import {
  computeEffectiveBorderWidth,
  computeSpacingScale,
  computeTypeRamp,
} from '../scale';
import { generateCssVariables } from './css';

function describeRadiusPersonality(md: number): string {
  if (md === 0) return 'Sharp architectural corners (0px across containers and controls).';
  if (md <= 4) return 'Crisp, utilitarian corners with minimal rounding.';
  if (md <= 10) return 'Balanced modern softness that keeps structure clear.';
  if (md <= 16) return 'Friendly, rounded surfaces suitable for approachable consumer UI.';
  return 'Expressive, pill-leaning geometry with generous corner rounding.';
}

function describeElevation(state: DesignSystemState, borderWidth: number): string {
  if (state.shape.borderStyle === 'hard-offset' || state.shape.elevation === 'hard-offset') {
    const borderPhrase = borderWidth === 0 ? 'borderless edges' : `solid ${borderWidth}px borders`;
    return `Hard-offset flat shadows paired with ${borderPhrase} (neo-editorial / brutalist cue). Avoid blurred drop shadows.`;
  }
  if (state.shape.elevation === 'none') {
    if (borderWidth === 0) {
      return 'Strictly flat and borderless — communicate hierarchy using surface stepping (`bg` -> `surface` -> `surface-alt`), never shadows.';
    }
    return `Strictly flat — communicate elevation with ${borderWidth}px hairline borders and surface stepping (\`bg\` -> \`surface\` -> \`surface-alt\`), never blurred drop shadows.`;
  }
  return 'Subtle, low-opacity ambient elevation paired with restrained borders.';
}

export function generateDesignMd(state: DesignSystemState): string {
  const safeName = sanitizeSystemName(state.name);
  const headingName = escapeMarkdownHeading(safeName);
  const slug = slugify(safeName);
  const prefix = state.exportOptions.cssPrefix;
  const v = (name: string) => `var(${cssVarName(name, prefix)})`;
  const varName = (name: string) => cssVarName(name, prefix);
  const displayFont = getFontOption(state.typography.displayFont);
  const bodyFont = getFontOption(state.typography.bodyFont);
  const monoFont = getFontOption(state.typography.monoFont);
  const spacing = computeSpacingScale(state.shape.spacingBase);
  const ramp = computeTypeRamp(state);
  const borderWidth = computeEffectiveBorderWidth(state);
  const lightAudit = auditPalette(state.palettes.light, 'light');
  const darkAudit = auditPalette(state.palettes.dark, 'dark');
  const lightFailures = lightAudit.filter((c) => c.result.ratio < c.minRatio);
  const darkFailures = darkAudit.filter((c) => c.result.ratio < c.minRatio);

  const lines: string[] = [];

  // YAML frontmatter (machine-readable tokens)
  lines.push('---');
  lines.push(`name: ${quoteYamlString(safeName)}`);
  lines.push(`slug: ${quoteYamlString(slug)}`);
  lines.push(`default_mode: ${quoteYamlString(state.mode)}`);
  lines.push('fonts:');
  lines.push(`  display: ${quoteYamlString(displayFont.label)}`);
  lines.push(`  body: ${quoteYamlString(bodyFont.label)}`);
  lines.push(`  mono: ${quoteYamlString(monoFont.label)}`);
  lines.push('colors:');
  lines.push('  light:');
  for (const meta of COLOR_ROLE_META) {
    lines.push(`    ${meta.cssName}: ${quoteYamlString(state.palettes.light[meta.key])}`);
  }
  lines.push('  dark:');
  for (const meta of COLOR_ROLE_META) {
    lines.push(`    ${meta.cssName}: ${quoteYamlString(state.palettes.dark[meta.key])}`);
  }
  lines.push('typography:');
  for (const step of ramp) {
    lines.push(`  ${step.key}:`);
    lines.push(`    font: ${step.fontRole}`);
    lines.push(`    size: ${quoteYamlString(step.sizeRem)}`);
    lines.push(`    size_px: ${step.sizePx}`);
    lines.push(`    weight: ${step.weight}`);
    lines.push(`    line_height: ${step.lineHeight}`);
    lines.push(`    letter_spacing: ${quoteYamlString(step.tracking)}`);
  }
  lines.push('rounded:');
  lines.push(`  sm: ${quoteYamlString(`${state.shape.radius.sm}px`)}`);
  lines.push(`  md: ${quoteYamlString(`${state.shape.radius.md}px`)}`);
  lines.push(`  lg: ${quoteYamlString(`${state.shape.radius.lg}px`)}`);
  lines.push(`  full: ${quoteYamlString(`${state.shape.radius.full}px`)}`);
  lines.push('spacing:');
  for (const [key, px] of Object.entries(spacing)) {
    lines.push(`  ${quoteYamlString(key)}: ${quoteYamlString(`${px}px`)}`);
  }
  lines.push(`border_width: ${quoteYamlString(`${borderWidth}px`)}`);
  lines.push(`border_style: ${quoteYamlString(state.shape.borderStyle)}`);
  lines.push(`elevation: ${quoteYamlString(state.shape.elevation)}`);
  if (prefix) {
    lines.push(`css_prefix: ${quoteYamlString(prefix)}`);
  }
  lines.push('---');
  lines.push('');

  // Human & AI-agent-readable specification prose
  lines.push(`# ${headingName} — Design System Spec`);
  lines.push('');
  lines.push(
    'This document defines the canonical visual tokens, contrast targets, and component rules for UI code generated in this repository.',
  );
  lines.push(
    `Default appearance is **${state.mode} mode**, with first-class dual-mode support via \`[data-theme="dark"]\`.`,
  );
  lines.push('');

  if (lightFailures.length > 0 || darkFailures.length > 0) {
    lines.push('> **Contrast Warning:** Some foreground/background token pairs currently fall below their target WCAG ratio.');
    if (lightFailures.length > 0) {
      lines.push(
        `> - Light mode: ${lightFailures.map((f) => `${f.label} (${formatRatio(f.result.ratio)}, target >= ${f.minRatio}:1)`).join(', ')}`,
      );
    }
    if (darkFailures.length > 0) {
      lines.push(
        `> - Dark mode: ${darkFailures.map((f) => `${f.label} (${formatRatio(f.result.ratio)}, target >= ${f.minRatio}:1)`).join(', ')}`,
      );
    }
    lines.push('');
  }

  lines.push('## Visual Philosophy');
  lines.push('');
  lines.push(`- **Geometry:** ${describeRadiusPersonality(state.shape.radius.md)}`);
  lines.push(`- **Elevation:** ${describeElevation(state, borderWidth)}`);
  lines.push(`- **Density:** ${state.shape.spacingBase}px base spacing unit (\`${spacing.xs}px\` to \`${spacing['2xl']}px\`).`);
  lines.push(`- **Borders:** ${borderWidth === 0 ? 'Borderless surface separation (`0px`).' : `Consistent \`${borderWidth}px\` solid outlines using \`${v('color-border')}\`.`}`);
  lines.push('');

  lines.push('## Color System');
  lines.push('');
  lines.push('| Token | CSS Variable | Light | Dark | Role |');
  lines.push('| :--- | :--- | :--- | :--- | :--- |');
  for (const meta of COLOR_ROLE_META) {
    lines.push(
      `| \`${meta.cssName}\` | \`${varName(`color-${meta.cssName}`)}\` | \`${state.palettes.light[meta.key]}\` | \`${state.palettes.dark[meta.key]}\` | ${meta.description} |`,
    );
  }
  lines.push('');

  lines.push('### Verified Contrast Ratios');
  lines.push('');
  lines.push('| Pairing | Light | Dark | Target |');
  lines.push('| :--- | :--- | :--- | :--- |');
  for (let i = 0; i < lightAudit.length; i++) {
    const l = lightAudit[i]!;
    const d = darkAudit[i]!;
    lines.push(
      `| ${l.label} | ${formatRatio(l.result.ratio)} (${l.result.level}) | ${formatRatio(d.result.ratio)} (${d.result.level}) | >= ${l.minRatio}:1 |`,
    );
  }
  lines.push('');

  lines.push('## Typography');
  lines.push('');
  lines.push(`- **Display / Headings:** \`${displayFont.label}\` (\`${v('font-display')}\`), weight \`${state.typography.headingWeight}\`, tracking \`${state.typography.headingTracking}em\`.`);
  lines.push(`- **Body:** \`${bodyFont.label}\` (\`${v('font-body')}\`), base size \`${state.typography.baseSize}px\`, weight \`${state.typography.bodyWeight}\`, line-height \`${state.typography.lineHeight}\`.`);
  lines.push(`- **Monospace / Code:** \`${monoFont.label}\` (\`${v('font-mono')}\`), use \`font-variant-numeric: tabular-nums\` for KPIs, prices, and tables.`);
  lines.push('');
  lines.push('| Step | Variable | Size | Weight | Line Height | Tracking |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
  for (const step of ramp) {
    lines.push(
      `| ${step.label} | \`${varName(`text-${step.key}`)}\` | \`${step.sizeRem}\` (${step.sizePx}px) | ${step.weight} | ${step.lineHeight} | \`${step.tracking}\` |`,
    );
  }
  lines.push('');

  lines.push('## Shape, Spacing & Borders');
  lines.push('');
  lines.push(`- **Border Radius:** \`sm\`=${state.shape.radius.sm}px (\`${v('radius-sm')}\`), \`md\`=${state.shape.radius.md}px (\`${v('radius-md')}\`), \`lg\`=${state.shape.radius.lg}px (\`${v('radius-lg')}\`), \`full\`=${state.shape.radius.full}px (\`${v('radius-full')}\`).`);
  lines.push(`- **Spacing Scale:** ${Object.entries(spacing).map(([k, px]) => `\`${k}\`=${px}px`).join(', ')}.`);
  lines.push(`- **Border Width:** \`${borderWidth}px\` (\`${v('border-width')}\`).`);
  lines.push('');

  lines.push('## Component Rules');
  lines.push('');
  lines.push(`- **Cards & Containers:** Fill with \`${v('color-surface')}\`, border \`${borderWidth}px solid ${v('color-border')}\`, radius \`${v('radius-lg')}\`, padding \`${v('space-lg')}\`.`);
  lines.push(`- **Buttons (Primary):** Fill \`${v('color-primary')}\`, ink \`${v('color-primary-text')}\`, radius \`${v('radius-md')}\`. Reserve for the single primary action per view or card.`);
  lines.push(`- **Buttons (Secondary / Ghost):** Fill \`transparent\` or \`${v('color-surface-alt')}\`, border \`${borderWidth}px solid ${v('color-border')}\`, ink \`${v('color-text')}\`.`);
  lines.push(`- **Inputs & Controls:** Fill \`${v('color-surface-alt')}\` or \`${v('color-surface')}\`, border \`${borderWidth}px solid ${v('color-border')}\`, radius \`${v('radius-md')}\`.`);
  lines.push(`- **Badges & Tags:** Radius \`${state.shape.radius.full === 0 ? v('radius-sm') : v('radius-full')}\`, use semantic tokens (\`success\`, \`warning\`, \`danger\`, \`accent\`) for meaning rather than decoration.`);
  lines.push(`- **Focus States:** Always render a visible \`:focus-visible\` outline of \`2px solid ${v('color-primary')}\` with \`2px\` offset.`);
  lines.push('');

  lines.push('## AI Agent Guardrails (Do / Don\'t)');
  lines.push('');
  lines.push('**Do:**');
  lines.push(`- Reference CSS custom properties (e.g., \`${v('color-primary')}\`, \`${v('radius-md')}\`, \`${v('space-md')}\`) instead of raw values.`);
  lines.push('- Keep Light and Dark mode in parity — every new component must look intentional under both `:root` and `[data-theme="dark"]`.');
  lines.push('- Preserve semantic hierarchy: `bg` (page) -> `surface` (card) -> `surface-alt` (nested/input).');
  lines.push('- Use `tabular-nums` for prices, metrics, percentages, and timestamps.');
  lines.push('');
  lines.push('**Don\'t:**');
  lines.push('- Do not hardcode hex colors, arbitrary pixel radii, or random spacing values inside components.');
  if (state.shape.elevation === 'none' && state.shape.borderStyle !== 'hard-offset') {
    lines.push('- Do not add blurred `box-shadow` gradients or glassmorphism (`backdrop-filter: blur`).');
  }
  lines.push('- Do not introduce unapproved purple/neon gradients or extra accent hues outside the palette.');
  lines.push('- Do not lower contrast below WCAG AA (4.5:1 for normal text, 3:1 for large text and UI controls).');
  lines.push('');

  lines.push('## CSS Tokens');
  lines.push('');
  lines.push('```css');
  lines.push(generateCssVariables(state).trimEnd());
  lines.push('```');

  if (state.exportOptions.includeAgentInstructions) {
    lines.push('');
    lines.push('## How to Use This File with AI Coding Agents');
    lines.push('');
    lines.push('1. Save this file as `DESIGN.md` at the root of your repository.');
    lines.push('2. Reference it in `AGENTS.md`, `CLAUDE.md`, or your editor rules: *"Follow `DESIGN.md` for all colors, typography, spacing, border radii, and dark mode styling."*');
    lines.push('3. Copy the CSS tokens block into your global stylesheet (`tokens.css`) and import it once at app startup.');
  }

  return `${lines.join('\n')}\n`;
}
