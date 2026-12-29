import type { ColorRoleKey, ColorRoles, DesignSystemState, ThemeMode } from '../../types/tokens';
import { normalizeHex, oklchToHex } from '../color';
import { sanitizeCssPrefix, sanitizeState } from '../sanitize';
import type { ImportResult } from './types';

const ROLE_ALIASES: Readonly<Record<string, ColorRoleKey>> = {
  bg: 'bg',
  background: 'bg',
  canvas: 'bg',
  surface: 'surface',
  card: 'surface',
  popover: 'surface',
  'surface-alt': 'surfaceAlt',
  surfacealt: 'surfaceAlt',
  secondary: 'surfaceAlt',
  muted: 'surfaceAlt',
  border: 'border',
  input: 'border',
  text: 'text',
  foreground: 'text',
  'card-foreground': 'text',
  'secondary-foreground': 'text',
  'text-muted': 'textMuted',
  textmuted: 'textMuted',
  'muted-foreground': 'textMuted',
  primary: 'primary',
  ring: 'primary',
  'primary-text': 'primaryText',
  primarytext: 'primaryText',
  'primary-foreground': 'primaryText',
  accent: 'accent',
  danger: 'danger',
  destructive: 'danger',
  error: 'danger',
  success: 'success',
  warning: 'warning',
};

/** Strips CSS comments in a single pass (handles unclosed `/*`). */
function stripCssCommentsLinear(input: string): string {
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
    if (end === -1) break;
    i = end + 2;
  }
  return out;
}

interface CssBlock {
  selector: string;
  body: string;
  inDarkMedia: boolean;
}

/** Extracts leaf declaration blocks while tracking enclosing @media dark blocks. */
function extractCssBlocks(input: string): CssBlock[] {
  const blocks: CssBlock[] = [];
  const stack: Array<{ prelude: string; inDarkMedia: boolean; bodyStart: number; hasChild: boolean }> = [];
  let preludeStart = 0;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '{') {
      const prelude = input.slice(preludeStart, i).trim();
      const parentDark = stack.length > 0 ? stack[stack.length - 1]!.inDarkMedia : false;
      const isDarkMedia =
        parentDark ||
        (prelude.toLowerCase().startsWith('@media') && /prefers-color-scheme\s*:\s*dark/i.test(prelude));
      if (stack.length > 0) stack[stack.length - 1]!.hasChild = true;
      stack.push({ prelude, inDarkMedia: isDarkMedia, bodyStart: i + 1, hasChild: false });
      preludeStart = i + 1;
    } else if (ch === '}') {
      const frame = stack.pop();
      if (frame && !frame.hasChild) {
        blocks.push({
          selector: frame.prelude,
          body: input.slice(frame.bodyStart, i),
          inDarkMedia: frame.inDarkMedia,
        });
      }
      preludeStart = i + 1;
    } else if (ch === ';' && stack.length === 0) {
      preludeStart = i + 1;
    }
  }
  return blocks;
}

function parseColorLiteral(raw: string): string | null {
  const trimmed = raw.trim();
  const hex = normalizeHex(trimmed);
  if (hex) return hex;

  const oklchMatch = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?(?:\s*\/\s*[\d.]+%?)?\s*\)$/i.exec(trimmed);
  if (oklchMatch) {
    const rawL = Number(oklchMatch[1]);
    const L = oklchMatch[2] === '%' ? rawL / 100 : rawL;
    const C = Number(oklchMatch[3]);
    const H = Number(oklchMatch[4]);
    if (Number.isFinite(L) && Number.isFinite(C) && Number.isFinite(H)) {
      return oklchToHex({ L, C, H });
    }
  }
  return null;
}

function parseDeclarations(block: string): Array<{ name: string; value: string }> {
  const out: Array<{ name: string; value: string }> = [];
  for (const part of block.split(';')) {
    const colon = part.indexOf(':');
    if (colon === -1) continue;
    const name = part.slice(0, colon).trim().toLowerCase();
    if (!name.startsWith('--')) continue;
    const value = part.slice(colon + 1).trim();
    if (value) out.push({ name, value });
  }
  return out;
}

function stripPrefixAndColor(name: string): { role: ColorRoleKey | null; prefix: string | null } {
  const raw = name.slice(2);
  const direct = ROLE_ALIASES[raw];
  if (direct) return { role: direct, prefix: null };

  const colorIdx = raw.indexOf('color-');
  if (colorIdx === 0) {
    return { role: ROLE_ALIASES[raw.slice(6)] ?? null, prefix: null };
  }
  if (colorIdx > 1 && raw[colorIdx - 1] === '-') {
    const role = ROLE_ALIASES[raw.slice(colorIdx + 6)] ?? null;
    const safePfx = sanitizeCssPrefix(raw.slice(0, colorIdx - 1));
    return { role, prefix: role && safePfx ? safePfx : null };
  }
  return { role: null, prefix: null };
}

function isDarkSelector(selector: string, inDarkMedia: boolean): boolean {
  if (inDarkMedia) return true;
  if (/data-theme\s*=\s*["']?dark["']?/.test(selector)) return true;
  if (/:not\(\s*\[data-theme\s*=\s*["']?light["']?\]\s*\)/.test(selector)) return true;
  return /(?:^|[\s,:(.])(?::root|html|body|[a-z0-9_-]+|:is\([^)]*|:where\([^)]*)?\.dark(?=$|[\s,:{)])/.test(selector);
}

export function importFromCss(cssText: string, baseState: DesignSystemState): ImportResult {
  const warnings: string[] = [];
  const matched = new Set<string>();
  const light: ColorRoles = { ...baseState.palettes.light };
  const dark: ColorRoles = { ...baseState.palettes.dark };
  let detectedPrefix: string | null = null;
  let mdRadius = baseState.shape.radius.md;
  let smRadius = baseState.shape.radius.sm;
  let lgRadius = baseState.shape.radius.lg;
  let fullRadius = baseState.shape.radius.full;
  let borderWidth = baseState.shape.borderWidth;

  const stripped = stripCssCommentsLinear(cssText);
  const blocks = extractCssBlocks(stripped);

  for (const { selector: rawSelector, body, inDarkMedia } of blocks) {
    const selector = rawSelector.toLowerCase();
    const isDark = isDarkSelector(selector, inDarkMedia);
    const isLight =
      !isDark &&
      (selector.includes(':root') ||
        /data-theme\s*=\s*["']?light["']?/.test(selector) ||
        selector.includes('@theme'));

    if (!isDark && !isLight) continue;
    const targetMode: ThemeMode = isDark ? 'dark' : 'light';
    const targetRoles = targetMode === 'dark' ? dark : light;

    for (const { name, value } of parseDeclarations(body)) {
      const color = parseColorLiteral(value);
      if (color) {
        const mapped = stripPrefixAndColor(name);
        if (mapped.role) {
          targetRoles[mapped.role] = color;
          matched.add(`${targetMode}.${mapped.role}`);
          if (mapped.prefix && !detectedPrefix) detectedPrefix = mapped.prefix;
          continue;
        }
      }

      const pxMatch = /^([\d.]+)(px|rem)$/.exec(value);
      if (pxMatch) {
        const num = Number(pxMatch[1]);
        const px = pxMatch[2] === 'rem' ? num * 16 : num;
        if (Number.isFinite(px)) {
          if (name.endsWith('radius-sm')) { smRadius = px; matched.add('radius.sm'); }
          else if (name.endsWith('radius-md') || name === '--radius') { mdRadius = px; matched.add('radius.md'); }
          else if (name.endsWith('radius-lg')) { lgRadius = px; matched.add('radius.lg'); }
          else if (name.endsWith('radius-full')) { fullRadius = px; matched.add('radius.full'); }
          else if (name.endsWith('border-width')) { borderWidth = px; matched.add('borderWidth'); }
        }
      }
    }
  }

  if (matched.size === 0) {
    warnings.push('No recognized CSS token variables found. Expect :root, [data-theme="dark"], or @theme blocks.');
  }

  const mdInt = Math.round(mdRadius);
  const nextSm = matched.has('radius.sm') ? Math.round(smRadius) : matched.has('radius.md') ? (mdInt === 0 ? 0 : Math.max(2, Math.round(mdInt * 0.5))) : baseState.shape.radius.sm;
  const nextLg = matched.has('radius.lg') ? Math.round(lgRadius) : matched.has('radius.md') ? (mdInt === 0 ? 0 : Math.min(32, Math.round(mdInt * 1.75))) : baseState.shape.radius.lg;
  const nextFull = matched.has('radius.full') ? Math.round(fullRadius) : baseState.shape.radius.full;
  const importedCustomScale = matched.has('radius.sm') || matched.has('radius.lg');

  const state = sanitizeState({
    ...baseState,
    activePresetId: null,
    palettes: { light, dark },
    shape: {
      ...baseState.shape,
      borderWidth,
      radius: {
        ...baseState.shape.radius,
        sm: nextSm,
        md: mdInt,
        lg: nextLg,
        full: nextFull,
        linked: importedCustomScale ? false : baseState.shape.radius.linked,
      },
    },
    exportOptions: {
      ...baseState.exportOptions,
      cssPrefix: detectedPrefix || baseState.exportOptions.cssPrefix,
    },
  });

  return { source: 'css', state, matched: [...matched], warnings };
}
