import { COLOR_ROLE_META, type DesignSystemState } from '../../types/tokens';
import { getFontOption } from '../../data/fonts';
import { auditPalette, formatApca, formatRatio } from '../color';
import {
  cssVarName,
  escapeMarkdownHeading,
  quoteYamlString,
  sanitizeSystemName,
  slugify,
} from '../sanitize';
import {
  computeEffectiveBorderWidth,
  computeMotionTokens,
  computeSpacingScale,
  computeTypeRamp,
} from '../scale';
import { generateCssVariables } from './css';
import { generateTailwindV4Theme } from './tailwind';
import { generateShadcnTheme } from './shadcn';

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
      return 'Flat and borderless. Use surface stepping (`bg` -> `surface` -> `surface-alt`) instead of shadows.';
    }
    return `Flat. Use ${borderWidth}px hairline borders and surface stepping (\`bg\` -> \`surface\` -> \`surface-alt\`) instead of blurred drop shadows.`;
  }
  return 'Subtle, low-opacity ambient elevation paired with restrained borders.';
}

const SHADCN_TOKEN_MAP: Record<string, string> = {
  'color-bg': '--background',
  'color-surface': '--card',
  'color-surface-alt': '--secondary',
  'color-border': '--border',
  'color-text': '--foreground',
  'color-text-muted': '--muted-foreground',
  'color-primary': '--primary',
  'color-primary-text': '--primary-foreground',
  'color-accent': '--accent',
  'color-danger': '--destructive',
  'color-success': '--chart-3',
  'color-warning': '--chart-4',
  'radius-sm': '--radius-sm',
  'radius-md': '--radius-md',
  'radius-lg': '--radius-lg',
  'focus-ring': '--ring',
};

export function generateDesignMd(state: DesignSystemState): string {
  const safeName = sanitizeSystemName(state.name);
  const headingName = escapeMarkdownHeading(safeName);
  const slug = slugify(safeName);
  const prefix = state.exportOptions.cssPrefix;
  const target = state.exportOptions.tokenTarget ?? 'css';
  const varName = (name: string) => {
    if (target === 'shadcn' && SHADCN_TOKEN_MAP[name]) return SHADCN_TOKEN_MAP[name]!;
    if (target === 'tailwind') {
      if (name === 'focus-ring') return '--color-primary';
      if (name === 'danger-soft') return '--color-danger-soft';
    }
    return cssVarName(name, target === 'css' ? prefix : '');
  };
  const v = (name: string) => `var(${varName(name)})`;

  const displayFont = getFontOption(state.typography.displayFont);
  const bodyFont = getFontOption(state.typography.bodyFont);
  const monoFont = getFontOption(state.typography.monoFont);
  const spacing = computeSpacingScale(state.shape.spacingBase);
  const ramp = computeTypeRamp(state);
  const motion = computeMotionTokens(state.shape.motion);
  const borderWidth = computeEffectiveBorderWidth(state);
  const lightAudit = auditPalette(state.palettes.light, 'light');
  const darkAudit = auditPalette(state.palettes.dark, 'dark');
  const lightFailures = lightAudit.filter((c) => c.result.ratio < c.minRatio);
  const darkFailures = darkAudit.filter((c) => c.result.ratio < c.minRatio);

  const lines: string[] = [];

  lines.push('---');
  lines.push(`name: ${quoteYamlString(safeName)}`);
  lines.push(`slug: ${quoteYamlString(slug)}`);
  lines.push(`default_mode: ${quoteYamlString(state.mode)}`);
  lines.push(`token_target: ${quoteYamlString(target)}`);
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
  lines.push('motion:');
  lines.push(`  fast: ${quoteYamlString(`${motion.fastMs}ms`)}`);
  lines.push(`  base: ${quoteYamlString(`${motion.baseMs}ms`)}`);
  lines.push(`  easing: ${quoteYamlString(motion.easing)}`);
  lines.push(`border_width: ${quoteYamlString(`${borderWidth}px`)}`);
  lines.push(`border_style: ${quoteYamlString(state.shape.borderStyle)}`);
  lines.push(`elevation: ${quoteYamlString(state.shape.elevation)}`);
  if (prefix && target === 'css') {
    lines.push(`css_prefix: ${quoteYamlString(prefix)}`);
  }
  lines.push('---');
  lines.push('');

  lines.push(`# ${headingName} — Design System Spec`);
  lines.push('');
  lines.push(
    `Design tokens, WCAG/APCA contrast checks, state recipes, and agent rules targeting **${target === 'shadcn' ? 'shadcn/ui (OKLCH)' : target === 'tailwind' ? 'Tailwind CSS v4' : 'CSS Custom Properties'}**.`,
  );
  lines.push(
    `Default appearance is **${state.mode} mode**, with parity across light (\`:root\`) and dark (\`${target === 'css' ? '[data-theme="dark"]' : '.dark'}\`).`,
  );
  lines.push('');

  if (lightFailures.length > 0 || darkFailures.length > 0) {
    lines.push('> **Contrast Warning:** Some foreground/background pairings fall below target WCAG ratio.');
    if (lightFailures.length > 0) {
      lines.push(`> - Light mode: ${lightFailures.map((f) => `${f.label} (${formatRatio(f.result.ratio)}, target >= ${f.minRatio}:1)`).join(', ')}`);
    }
    if (darkFailures.length > 0) {
      lines.push(`> - Dark mode: ${darkFailures.map((f) => `${f.label} (${formatRatio(f.result.ratio)}, target >= ${f.minRatio}:1)`).join(', ')}`);
    }
    lines.push('');
  }

  lines.push('## Visual Philosophy');
  lines.push('');
  lines.push(`- **Geometry:** ${describeRadiusPersonality(state.shape.radius.md)}`);
  lines.push(`- **Elevation:** ${describeElevation(state, borderWidth)}`);
  lines.push(`- **Density:** ${state.shape.spacingBase}px base spacing unit (\`${spacing.xs}px\` to \`${spacing['2xl']}px\`).`);
  lines.push(`- **Motion:** \`${motion.fastMs}ms\` micro / \`${motion.baseMs}ms\` transitions using \`${motion.easing}\`; always honor \`prefers-reduced-motion: reduce\`.`);
  lines.push('');

  lines.push('## Token Reference Map (Primitives → Semantics)');
  lines.push('');
  lines.push('| Semantic Role | Variable | Light | Dark | Component Usage |');
  lines.push('| :--- | :--- | :--- | :--- | :--- |');
  for (const meta of COLOR_ROLE_META) {
    lines.push(
      `| \`${meta.cssName}\` | \`${varName(`color-${meta.cssName}`)}\` | \`${state.palettes.light[meta.key]}\` | \`${state.palettes.dark[meta.key]}\` | ${meta.description} |`,
    );
  }
  lines.push('');

  lines.push('### Verified Contrast Ratios (WCAG 2.2 + APCA)');
  lines.push('');
  lines.push('| Pairing | Light (WCAG / APCA) | Dark (WCAG / APCA) | Target |');
  lines.push('| :--- | :--- | :--- | :--- |');
  for (let i = 0; i < lightAudit.length; i++) {
    const l = lightAudit[i]!;
    const d = darkAudit[i]!;
    lines.push(
      `| ${l.label} | ${formatRatio(l.result.ratio)} ${l.result.level} (${formatApca(l.result.apcaLc)}) | ${formatRatio(d.result.ratio)} ${d.result.level} (${formatApca(d.result.apcaLc)}) | >= ${l.minRatio}:1 |`,
    );
  }
  lines.push('');

  lines.push('## Typography');
  lines.push('');
  lines.push(`- **Display:** \`${displayFont.label}\`, weight \`${state.typography.headingWeight}\`, tracking \`${state.typography.headingTracking}em\`.`);
  lines.push(`- **Body:** \`${bodyFont.label}\`, base \`${state.typography.baseSize}px\`, weight \`${state.typography.bodyWeight}\`, line-height \`${state.typography.lineHeight}\`, prose measure \`${state.typography.measureCh ?? 65}ch\`.`);
  lines.push(`- **Mono:** \`${monoFont.label}\`, apply \`font-variant-numeric: tabular-nums\` on prices, KPIs, and table metrics.`);
  lines.push('');
  lines.push('| Step | Size | Weight | Line Height | Tracking |');
  lines.push('| :--- | :--- | :--- | :--- | :--- |');
  for (const step of ramp) {
    lines.push(`| ${step.label} | \`${step.sizeRem}\` (${step.sizePx}px) | ${step.weight} | ${step.lineHeight} | \`${step.tracking}\` |`);
  }
  lines.push('');

  lines.push('## Component State Recipes');
  lines.push('');
  lines.push('| Component | Default | Hover | Active | Focus-Visible | Disabled / Error |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
  lines.push(`| Primary Button | bg \`${v('color-primary')}\`, fg \`${v('color-primary-text')}\` | ${target === 'shadcn' ? 'hover opacity 0.92' : `bg \`${v('color-primary-hover')}\``} | ${target === 'shadcn' ? 'active scale 0.99' : `bg \`${v('color-primary-active')}\`, scale 0.99`} | outline 2px \`${v('focus-ring')}\` +2px | opacity 0.45, cursor not-allowed |`);
  lines.push(`| Secondary Button | bg \`${v('color-surface-alt')}\`, border \`${v('color-border')}\` | bg \`${v('color-bg')}\` | border \`${v('color-text-muted')}\` | outline 2px \`${v('focus-ring')}\` +2px | opacity 0.45 |`);
  lines.push(`| Input / Select | bg \`${v('color-surface-alt')}\`, ${borderWidth}px \`${v('color-border')}\` | border \`${v('color-text-muted')}\` | border \`${v('color-primary')}\` | outline 2px \`${v('focus-ring')}\` +1px | error: border \`${v('color-danger')}\`${target === 'shadcn' ? ' (subtle destructive ring)' : `, tint \`${v('danger-soft')}\``} |`);
  lines.push(`| Card / Panel | bg \`${v('color-surface')}\`, r=\`${state.shape.radius.lg}px\`, p=\`${spacing.lg}px\` | interactive cards: border \`${v('color-primary')}\` | — | outline 2px \`${v('focus-ring')}\` | loading: skeleton \`${v('color-surface-alt')}\` |`);
  lines.push(`| Status Pill | r=\`${state.shape.radius.full === 0 ? state.shape.radius.sm : state.shape.radius.full}px\`, soft tint bg + semantic fg | — | — | — | pair every status with text/icon (never color alone) |`);
  lines.push('');

  lines.push('## Anti-Pattern Regression Checklist (AI Agents)');
  lines.push('');
  lines.push('- [ ] Zero raw `#hex` / `rgb()` / `hsl()` literals inside component files (reference semantic tokens only).');
  if (state.shape.radius.md === 0) {
    lines.push('- [ ] Zero non-zero `border-radius` / `rounded-*` utilities (strict `0px` sharp geometry).');
  } else {
    lines.push(`- [ ] Only on-scale radii used: \`${state.shape.radius.sm}px\`, \`${state.shape.radius.md}px\`, \`${state.shape.radius.lg}px\`, \`${state.shape.radius.full}px\`.`);
  }
  if (state.shape.elevation === 'none' && state.shape.borderStyle !== 'hard-offset') {
    lines.push('- [ ] Zero blurred `box-shadow`, glow effects, or `backdrop-filter: blur` (strict flat elevation).');
  }
  lines.push('- [ ] Every new view verified in both Light and Dark mode with no contrast < 4.5:1 for normal text.');
  lines.push('- [ ] Every interactive element has a visible `:focus-visible` indicator and `>= 24×24px` hit target.');
  lines.push('- [ ] Numeric columns, prices, and KPIs use `tabular-nums`.');

  if (state.exportOptions.embedCssTokens) {
    const embeddedCss =
      target === 'shadcn'
        ? generateShadcnTheme(state)
        : target === 'tailwind'
          ? generateTailwindV4Theme(state)
          : generateCssVariables(state);
    lines.push('');
    lines.push('## Embedded Stylesheet');
    lines.push('');
    lines.push('```css');
    lines.push(embeddedCss.trimEnd());
    lines.push('```');
  } else {
    lines.push('');
    lines.push('> **Token File:** Keep CSS variables in `tokens.css`, `theme.css` (Tailwind v4), or `globals.css` (shadcn/ui) so this `DESIGN.md` stays short. Enable *"Embed CSS"* in TokenSpec if you want a single self-contained file.');
  }

  if (state.exportOptions.includeAgentInstructions) {
    lines.push('');
    lines.push('## How to Reference in Coding Agents');
    lines.push('');
    lines.push('Add one line to `AGENTS.md`, `CLAUDE.md`, or `.cursor/rules/design.mdc`:');
    lines.push('');
    lines.push('> *"Before creating or modifying UI code, read `DESIGN.md` and use only the documented tokens, state recipes, and contrast checks."*');
  }

  return `${lines.join('\n')}\n`;
}
