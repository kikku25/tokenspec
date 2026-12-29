import { COLOR_ROLE_META, type DesignSystemState } from '../types/tokens';
import { normalizeHex, oklabDistance } from './color';
import { cssVarName } from './sanitize';

export interface LintIssue {
  line: number;
  severity: 'error' | 'warn';
  rule: 'hardcoded-color' | 'off-scale-radius' | 'forbidden-shadow' | 'backdrop-blur' | 'arbitrary-tailwind' | 'dark-parity';
  match: string;
  suggestion: string;
}

export const MAX_LINT_BYTES = 128_000;

function stripCommentsPreserveLines(input: string): string {
  let out = '';
  let i = 0;
  let quote: '"' | "'" | null = null;
  while (i < input.length) {
    const ch = input[i]!;
    const next = input[i + 1] ?? '';
    if (quote) {
      out += ch;
      if (ch === '\\' && next) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      const end = input.indexOf('*/', i + 2);
      const chunk = end === -1 ? input.slice(i) : input.slice(i, end + 2);
      out += chunk.replace(/[^\n]/g, ' ');
      if (end === -1) break;
      i = end + 2;
      continue;
    }
    if (ch === '/' && next === '/' && (i === 0 || input[i - 1] !== ':')) {
      const end = input.indexOf('\n', i + 2);
      const chunk = end === -1 ? input.slice(i) : input.slice(i, end);
      out += ' '.repeat(chunk.length);
      if (end === -1) break;
      i = end;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function findNearestToken(hex: string, state: DesignSystemState): string {
  const roles = state.palettes[state.mode];
  const prefix = state.exportOptions.cssPrefix;
  let bestKey = 'color-text';
  let bestDist = Infinity;
  for (const meta of COLOR_ROLE_META) {
    const dist = oklabDistance(hex, roles[meta.key]);
    if (dist < bestDist) {
      bestDist = dist;
      bestKey = `color-${meta.cssName}`;
    }
  }
  return `var(${cssVarName(bestKey, prefix)})`;
}

function isHardOffsetShadow(layer: string): boolean {
  const t = layer.trim().replace(/^inset\s+/i, '');
  const lenFirst = t.match(/^-?\d+(?:\.\d+)?(?:px)?\s+-?\d+(?:\.\d+)?(?:px)?\s+(-?\d+(?:\.\d+)?)(?:px)?/);
  if (lenFirst) return Number(lenFirst[1]) === 0;
  // Color-first syntax: e.g. `#000 2px 2px 0`
  const colorFirst = t.match(/^(?:#[0-9a-fA-F]{3,8}|(?:rgba?|hsla?|oklch)\([^)]+\)|[a-z]+)\s+-?\d+(?:\.\d+)?(?:px)?\s+-?\d+(?:\.\d+)?(?:px)?\s+(-?\d+(?:\.\d+)?)(?:px)?/i);
  if (colorFirst) return Number(colorFirst[1]) === 0;
  return false;
}

export function lintSnippet(code: string, state: DesignSystemState): LintIssue[] {
  const capped = code.length > MAX_LINT_BYTES ? code.slice(0, MAX_LINT_BYTES) : code;
  const cleaned = stripCommentsPreserveLines(capped);
  const issues: LintIssue[] = [];
  const lines = cleaned.split(/\r?\n/);
  const allowedRadii = new Set([
    state.shape.radius.sm,
    state.shape.radius.md,
    state.shape.radius.lg,
    state.shape.radius.full,
  ]);
  const forbidBlurShadow = state.shape.elevation === 'none' && state.shape.borderStyle !== 'hard-offset';

  let tokenDepth = 0;
  let hasRoot = false;
  let hasDark = false;

  const darkSelectorRe = /(?:^|[\s,:(.])(?::root|html|body)?\.dark(?=$|[\s,:{)])|data-theme\s*=\s*["']?dark["']?|prefers-color-scheme\s*:\s*dark/;
  const tokenStartRe = /(?:^|[\s,])(:root|@theme|\[data-theme\s*=\s*["']?(?:dark|light)["']?\]|(?::root|html|body)?\.dark(?=$|[\s,:{]))/;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const lineNum = i + 1;
    const trimmed = line.trim();

    const opens = (line.match(/\{/g) ?? []).length;
    const closes = (line.match(/\}/g) ?? []).length;

    if (/(?:^|[\s,])(:root|@theme)\b/.test(trimmed)) hasRoot = true;
    if (darkSelectorRe.test(trimmed)) hasDark = true;

    const startsTokenBlock = tokenDepth === 0 && tokenStartRe.test(trimmed) && opens > 0;
    if (startsTokenBlock) {
      tokenDepth = Math.max(0, opens - closes);
      const braceContent = line.slice(line.indexOf('{') + 1, line.lastIndexOf('}') === -1 ? line.length : line.lastIndexOf('}')).trim();
      if (tokenDepth > 0 || !braceContent || braceContent.split(';').every((s) => !s.trim() || s.trim().startsWith('--'))) {
        continue;
      }
    } else if (tokenDepth > 0) {
      tokenDepth = Math.max(0, tokenDepth + opens - closes);
      if (/^\s*--/.test(line)) continue;
    }

    // Track arbitrary Tailwind hex spans so we do not double-report them as standalone hex errors.
    const twRanges: Array<[number, number]> = [];
    const twArbRe = /\b(?:bg|text|border|rounded|p|px|py|gap)-\[(#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?|\d+(?:\.\d+)?px)\]/g;
    let m: RegExpExecArray | null;
    while ((m = twArbRe.exec(line)) !== null) {
      twRanges.push([m.index, m.index + m[0].length]);
      const raw = m[1]!;
      const norm = raw.startsWith('#') ? normalizeHex(raw) : null;
      issues.push({
        line: lineNum,
        severity: 'warn',
        rule: 'arbitrary-tailwind',
        match: m[0],
        suggestion: norm
          ? `Use semantic token near ${findNearestToken(norm, state)}`
          : 'Use an on-scale spacing or radius token instead of arbitrary px',
      });
    }

    // 1. Hardcoded hex literals (ignore href="#...", url(#...), 0-alpha transparent hex, and prose PR/issue refs)
    const hexRe = /#[0-9a-fA-F]{3}(?:[0-9a-fA-F]|(?:[0-9a-fA-F]{3}(?:[0-9a-fA-F]{2})?))?\b/g;
    while ((m = hexRe.exec(line)) !== null) {
      if (twRanges.some(([s, e]) => m!.index >= s && m!.index < e)) continue;
      const before = line.slice(Math.max(0, m.index - 10), m.index);
      if (/href\s*=\s*["']$/.test(before) || /url\(\s*["']?$/.test(before)) continue;
      if (/\b(?:PR|issue)\s+$/i.test(before)) continue;

      const raw = m[0];
      if ((raw.length === 9 && raw.slice(7).toLowerCase() === '00') || (raw.length === 5 && raw[4] === '0')) {
        continue;
      }
      const norm = normalizeHex(raw.length === 5 ? raw.slice(0, 4) : raw.length === 9 ? raw.slice(0, 7) : raw);
      if (!norm) continue;
      issues.push({
        line: lineNum,
        severity: 'error',
        rule: 'hardcoded-color',
        match: raw,
        suggestion: `Replace with ${findNearestToken(norm, state)}`,
      });
    }

    // 2. Off-scale border-radius (supports px/rem and multi-value shorthand)
    const radDeclRe = /border-radius\s*:\s*([^;}]+)/gi;
    while ((m = radDeclRe.exec(line)) !== null) {
      const valRe = /(\d+(?:\.\d+)?)(px|rem)/gi;
      let vm: RegExpExecArray | null;
      while ((vm = valRe.exec(m[1]!)) !== null) {
        const px = vm[2]!.toLowerCase() === 'rem' ? Math.round(Number(vm[1]) * 16 * 10) / 10 : Number(vm[1]);
        if (!allowedRadii.has(px)) {
          issues.push({
            line: lineNum,
            severity: 'warn',
            rule: 'off-scale-radius',
            match: vm[0],
            suggestion: `Allowed radii: ${[...allowedRadii].map((n) => `${n}px`).join(', ')}`,
          });
        }
      }
    }

    // 3. Forbidden blurred box-shadow / glassmorphism
    const shadowRe = /box-shadow\s*:\s*([^;}]+)/gi;
    while (forbidBlurShadow && (m = shadowRe.exec(line)) !== null) {
      const val = m[1]!.replace(/\s*!important\s*$/i, '').trim();
      if (/^(none|inherit|initial|unset|var\([^)]+\))$/i.test(val)) continue;
      const layers = val.split(/,(?![^(]*\))/);
      if (layers.some((layer) => !isHardOffsetShadow(layer))) {
        issues.push({
          line: lineNum,
          severity: 'warn',
          rule: 'forbidden-shadow',
          match: `box-shadow: ${m[1]!.trim()}`,
          suggestion: 'This system uses flat elevation; remove blurred box-shadow.',
        });
      }
    }

    if (forbidBlurShadow && /backdrop-filter\s*:\s*blur/i.test(line)) {
      issues.push({
        line: lineNum,
        severity: 'warn',
        rule: 'backdrop-blur',
        match: trimmed,
        suggestion: 'Avoid glassmorphism blur; use solid surface tokens instead.',
      });
    }
  }

  if (hasRoot && !hasDark) {
    issues.push({
      line: 1,
      severity: 'warn',
      rule: 'dark-parity',
      match: ':root without dark block',
      suggestion: 'Add matching [data-theme="dark"] or .dark overrides for theme parity.',
    });
  }

  return issues;
}

export function buildLintFixPrompt(issues: readonly LintIssue[], state: DesignSystemState): string {
  if (issues.length === 0) return 'No token drift issues found.';
  const lines = [
    `Fix these ${issues.length} token drift issue(s) to match **${state.name}** (\`DESIGN.md\`):`,
    '',
  ];
  for (const issue of issues.slice(0, 40)) {
    lines.push(`- Line ${issue.line} [\`${issue.rule}\`]: \`${issue.match}\` → ${issue.suggestion}`);
  }
  lines.push('', 'Keep layout and logic unchanged; replace hardcoded values with semantic CSS variables.');
  return lines.join('\n');
}
