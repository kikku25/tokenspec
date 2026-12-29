import {
  ALLOWED_BORDER_STYLES,
  ALLOWED_ELEVATION_MODES,
  COLOR_ROLE_META,
  type BorderStyle,
  type ColorRoles,
  type DesignSystemState,
  type ElevationMode,
} from '../../types/tokens';
import { normalizeHex } from '../color';
import { sanitizeState } from '../sanitize';
import { importFromCss } from './css';
import type { ImportResult } from './types';

function unquote(val: string): string {
  const t = val.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    try {
      return t.startsWith('"') ? (JSON.parse(t) as string) : t.slice(1, -1);
    } catch {
      return t.slice(1, -1);
    }
  }
  return t;
}

/** Parses the subset of YAML frontmatter emitted in DESIGN.md. */
export function importFromDesignMd(mdText: string, baseState: DesignSystemState): ImportResult {
  const matched: string[] = [];
  const warnings: string[] = [];
  const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---/.exec(mdText);

  if (!fmMatch) {
    // Fallback: try parsing any embedded CSS block inside DESIGN.md.
    const cssFallback = /```css\r?\n([\s\S]*?)```/.exec(mdText);
    if (cssFallback) {
      const res = importFromCss(cssFallback[1]!, baseState);
      return { ...res, source: 'design-md', warnings: [...res.warnings, 'No YAML frontmatter found; imported embedded CSS block instead.'] };
    }
    return {
      source: 'design-md',
      state: baseState,
      matched: [],
      warnings: ['No YAML frontmatter (--- ... ---) or ```css``` block found in DESIGN.md.'],
    };
  }

  const lines = fmMatch[1]!.split(/\r?\n/);
  const light: ColorRoles = { ...baseState.palettes.light };
  const dark: ColorRoles = { ...baseState.palettes.dark };
  const radius = { ...baseState.shape.radius };
  let name = baseState.name;
  let mode = baseState.mode;
  let borderWidth = baseState.shape.borderWidth;
  let borderStyle = baseState.shape.borderStyle;
  let elevation = baseState.shape.elevation;
  let cssPrefix = baseState.exportOptions.cssPrefix;

  let section = '';
  let subsection = '';

  const roleByCssName = new Map(COLOR_ROLE_META.map((m) => [m.cssName, m.key]));

  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trimStart().startsWith('#')) continue;
    const indent = rawLine.length - rawLine.trimStart().length;
    const trimmed = rawLine.trim();
    const colon = trimmed.indexOf(':');
    if (colon === -1) continue;
    const key = unquote(trimmed.slice(0, colon));
    const valRaw = trimmed.slice(colon + 1).trim();

    if (indent === 0) {
      section = key;
      subsection = '';
      if (!valRaw) continue;
      const val = unquote(valRaw);
      if (key === 'name') { name = val; matched.push('name'); }
      else if (key === 'default_mode' && (val === 'light' || val === 'dark')) { mode = val; matched.push('mode'); }
      else if (key === 'border_width') {
        const bw = Number.parseFloat(val);
        if (Number.isFinite(bw) && bw >= 0) { borderWidth = bw; matched.push('borderWidth'); }
      }
      else if (key === 'border_style' && ALLOWED_BORDER_STYLES.includes(val as BorderStyle)) {
        borderStyle = val as BorderStyle;
        matched.push('borderStyle');
      }
      else if (key === 'elevation' && ALLOWED_ELEVATION_MODES.includes(val as ElevationMode)) {
        elevation = val as ElevationMode;
        matched.push('elevation');
      }
      else if (key === 'css_prefix') { cssPrefix = val; matched.push('cssPrefix'); }
    } else if (indent === 2) {
      if (!valRaw) {
        subsection = key;
        continue;
      }
      const val = unquote(valRaw);
      if (section === 'rounded' && (key === 'sm' || key === 'md' || key === 'lg' || key === 'full')) {
        const px = Number.parseFloat(val);
        if (Number.isFinite(px)) { radius[key] = Math.round(px); matched.push(`rounded.${key}`); }
      }
    } else if (indent >= 4 && section === 'colors' && (subsection === 'light' || subsection === 'dark')) {
      const roleKey = roleByCssName.get(key);
      const hex = normalizeHex(unquote(valRaw));
      if (roleKey && hex) {
        if (subsection === 'light') light[roleKey] = hex;
        else dark[roleKey] = hex;
        matched.push(`colors.${subsection}.${key}`);
      }
    }
  }

  if (matched.length === 0) {
    warnings.push('YAML frontmatter parsed, but no recognized TokenSpec fields were found.');
  }

  return {
    source: 'design-md',
    state: sanitizeState({
      ...baseState,
      name,
      mode,
      activePresetId: null,
      palettes: { light, dark },
      shape: { ...baseState.shape, radius, borderWidth, borderStyle, elevation },
      exportOptions: { ...baseState.exportOptions, cssPrefix },
    }),
    matched,
    warnings,
  };
}
