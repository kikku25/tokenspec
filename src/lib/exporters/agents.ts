import type { DesignSystemState } from '../../types/tokens';
import { escapeMarkdownHeading, quoteYamlString, sanitizeSystemName } from '../sanitize';
import { computeEffectiveBorderWidth } from '../scale';

export type AgentSnippetKind = 'agents-md' | 'claude-md' | 'cursor-mdc' | 'prompt';
export type PromptTaskKind = 'dashboard' | 'pricing' | 'settings' | 'docs';

export function generateAgentSnippet(
  state: DesignSystemState,
  kind: AgentSnippetKind,
  task: PromptTaskKind = 'dashboard',
): string {
  const name = sanitizeSystemName(state.name);
  const headingName = escapeMarkdownHeading(name);
  const borderWidth = computeEffectiveBorderWidth(state);
  const measureCh = state.typography.measureCh ?? 65;
  const target = state.exportOptions.tokenTarget ?? 'css';
  const tokenFile = target === 'shadcn' ? 'globals.css' : target === 'tailwind' ? 'theme.css' : 'tokens.css';

  const rules = [
    `- Read \`DESIGN.md\` before creating or editing any UI component.`,
    `- Import and consume semantic tokens from \`${tokenFile}\` — never hardcode raw hex/rgb/hsl values.`,
    `- Geometry: \`radius-sm: ${state.shape.radius.sm}px\`, \`radius-md: ${state.shape.radius.md}px\`, \`radius-lg: ${state.shape.radius.lg}px\`, \`border-width: ${borderWidth}px\`.`,
    state.shape.elevation === 'none' && state.shape.borderStyle !== 'hard-offset'
      ? '- Strict flat elevation: no blurred drop shadows or glassmorphism.'
      : `- Elevation mode: \`${state.shape.elevation}\` (border style \`${state.shape.borderStyle}\`).`,
    '- Maintain full Light + Dark mode parity on every view and interactive state (`hover`, `active`, `focus-visible`, `disabled`, `error`).',
    '- Enforce WCAG AA contrast (`>= 4.5:1` text, `>= 3:1` UI) and use `tabular-nums` for numbers.',
  ].join('\n');

  if (kind === 'agents-md') {
    return `## Design System (${headingName})\n\n${rules}\n`;
  }

  if (kind === 'claude-md') {
    return [
      `# ${headingName} — UI Guidelines for Claude Code`,
      '',
      rules,
      '',
      '## Verification',
      '- After UI changes, inspect both Light and Dark modes and confirm no hardcoded hex colors were added.',
      '- Run `npm run typecheck && npm run lint && npm run test:run && npm run build`.',
      '',
    ].join('\n');
  }

  if (kind === 'cursor-mdc') {
    return [
      '---',
      `description: ${quoteYamlString(`Enforce ${name} design tokens and DESIGN.md rules on UI files`)}`,
      'globs: ["**/*.css", "**/*.tsx", "**/*.jsx", "**/*.html"]',
      'alwaysApply: false',
      '---',
      '',
      `# ${headingName} Design System Rules`,
      '',
      rules,
      '',
    ].join('\n');
  }

  const taskDesc: Record<PromptTaskKind, string> = {
    dashboard: 'a responsive SaaS dashboard shell with collapsible sidebar, top search/breadcrumbs, KPI tiles, filterable data table, and confirmation modal',
    pricing: 'a pricing page with Monthly/Annual billing toggle, 3 flat plan cards, comparison checklist, and FAQ accordion',
    settings: 'a workspace settings page with profile form, validation errors, notification switches, API keys table, and destructive danger zone',
    docs: `a documentation page with sticky left TOC, readable ${measureCh}ch prose measure, callout boxes, code snippets, and comparison table`,
  };

  return [
    `Build ${taskDesc[task]} for **${name}**.`,
    '',
    'Strict constraints:',
    rules,
    `- Default to ${state.mode} mode and ensure seamless switching to the opposite mode.`,
    '- Output clean, accessible semantic HTML with keyboard navigation and visible focus indicators.',
    '',
  ].join('\n');
}
