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
  while (i < input.length) {
    const start = input.indexOf('/*', i);
    if (start === -1) {
      out += input.slice(i);
      break;
    }
    out += input.slice(i, start);
    const end = input.indexOf('*/', start + 2);
    const chunk = end === -1 ? input.slice(start) : input.slice(start, end + 2);
    out += chunk.replace(/[^\n]/g, ' ');
    if (end === -1) break;
    i = end + 2;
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

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const lineNum = i + 1;
    const trimmed = line.trim();

    const opens = (line.match(/\{/g) ?? []).length;
    const closes = (line.match(/\}/g) ?? []).length;

    if (/(^|[\s,])(:root|@theme)\b/.test(trimmed)) hasRoot = true;
    if (
      /data-theme\s*=\s*["']dark["']/.test(trimmed) ||
      /prefers-color-scheme\s*:\s*dark/.test(trimmed) ||
      /(^|[\s,])\.dark(?=$|[\s,:{])/.test(trimmed)
    ) {
      hasDark = true;
    }

    const startsTokenBlock =
      tokenDepth === 0 &&
      /(^|[\s,])(:root|@theme|\[data-theme\s*=\s*["'](?:dark|light)["']\]|\.dark(?=$|[\s,:{]))/.test(trimmed) &&
      opens > 0;

    if (startsTokenBlock) {
      tokenDepth = Math.max(0, opens - closes);
      // Skip pure variable definition lines inside the token block.
      if (tokenDepth > 0 || /^\s*:root\s*\{\s*--/.test(line)) continue;
    } else if (tokenDepth > 0) {
      tokenDepth = Math.max(0, tokenDepth + opens - closes);
      if (/^\s*--/.test(line)) continue;
    }

    // 1. Hardcoded hex literals (ignore plain URL/href fragments like href="#abc")
    const hexRe = /#[0-9a-fA-F]{3}(?:[0-9a-fA-F]|(?:[0-9a-fA-F]{3}(?:[0-9a-fA-F]{2})?))?\b/g;
    let m: RegExpExecArray | null;
    while ((m = hexRe.exec(line)) !== null) {
      const prevChar = line[m.index - 1] ?? '';
      if (prevChar === '"' || prevChar === "'") {
        // Allow href="#..." links; still flag inside className/bg-[#...] or quotes with 6-digit hex.
        const before = line.slice(Math.max(0, m.index - 8), m.index);
        if (/href\s*=\s*["']$/.test(before)) continue;
      }
      const raw = m[0];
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

    // 2. Arbitrary Tailwind color/radius/spacing utilities
    const twArbRe = /\b(?:bg|text|border|rounded|p|px|py|gap)-\[(#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?|\d+(?:\.\d+)?px)\]/g;
    while ((m = twArbRe.exec(line)) !== null) {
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

    // 3. Off-scale border-radius
    const radRe = /border-radius\s*:\s*(\d+(?:\.\d+)?)px/gi;
    while ((m = radRe.exec(line)) !== null) {
      const px = Number(m[1]);
      if (!allowedRadii.has(px)) {
        issues.push({
          line: lineNum,
          severity: 'warn',
          rule: 'off-scale-radius',
          match: m[0],
          suggestion: `Allowed radii: ${[...allowedRadii].map((n) => `${n}px`).join(', ')}`,
        });
      }
    }

    // 4. Forbidden blurred box-shadow / glassmorphism
    const shadowMatch = /box-shadow\s*:\s*([^;}]+)/i.exec(line);
    if (forbidBlurShadow && shadowMatch) {
      const val = shadowMatch[1]!.trim();
      if (!/^(none|inherit|initial|unset|var\([^)]+\))$/i.test(val)) {
        const layers = val.split(/,(?![^(]*\))/);
        const hasBlur = layers.some((layer) => {
          const t = layer.trim().replace(/^inset\s+/i, '');
          const nums = t.match(/^-?\d+(?:\.\d+)?(?:px)?\s+-?\d+(?:\.\d+)?(?:px)?\s+(-?\d+(?:\.\d+)?)(?:px)?/);
          return nums ? Number(nums[1]) > 0 : true;
        });
        if (hasBlur) {
          issues.push({
            line: lineNum,
            severity: 'warn',
            rule: 'forbidden-shadow',
            match: `box-shadow: ${val}`,
            suggestion: 'System uses strict flat elevation — remove blurred box-shadow.',
          });
        }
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
  if (issues.length === 0) return 'No token drift issues found — code adheres to DESIGN.md.';
  const lines = [
    `Fix the following ${issues.length} design-token drift issue(s) to strictly follow **${state.name}** (\`DESIGN.md\`):`,
    '',
  ];
  for (const issue of issues.slice(0, 40)) {
    lines.push(`- Line ${issue.line} [\`${issue.rule}\`]: \`${issue.match}\` → ${issue.suggestion}`);
  }
  lines.push('', 'Do not alter layout or logic; replace hardcoded values with semantic CSS variables.');
  return lines.join('\n');
}
