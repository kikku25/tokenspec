import type { ColorRoleKey, ColorRoles, ThemeMode } from '../types/tokens';

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface Hsl {
  h: number;
  s: number;
  l: number;
}

export type WcagLevel = 'AAA' | 'AA' | 'AA Large' | 'Fail';

export interface ContrastResult {
  ratio: number;
  level: WcagLevel;
  passesAA: boolean;
  passesAALarge: boolean;
}

export interface ContrastCheckItem {
  id: string;
  label: string;
  fgKey: ColorRoleKey;
  bgKey: ColorRoleKey;
  fg: string;
  bg: string;
  /** Non-empty when checked against an alpha-tinted surface (e.g., soft badge). */
  bgAlpha?: number;
  minRatio: number;
  result: ContrastResult;
}

const HEX_3_OR_6 = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function normalizeHex(raw: string): string | null {
  const trimmed = raw.trim();
  const match = HEX_3_OR_6.exec(trimmed);
  if (!match) return null;
  const digits = match[1]!.toLowerCase();
  if (digits.length === 3) {
    return `#${digits[0]}${digits[0]}${digits[1]}${digits[1]}${digits[2]}${digits[2]}`;
  }
  return `#${digits}`;
}

export function isValidHex(raw: string): boolean {
  return normalizeHex(raw) !== null;
}

export function hexToRgb(hex: string): Rgb {
  const normalized = normalizeHex(hex) ?? '#000000';
  const value = normalized.slice(1);
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const toHex = (v: number) => clampByte(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function blendHexOver(fg: string, bg: string, alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha));
  const f = hexToRgb(fg);
  const b = hexToRgb(bg);
  return rgbToHex({
    r: f.r * a + b.r * (1 - a),
    g: f.g * a + b.g * (1 - a),
    b: f.b * a + b.b * (1 - a),
  });
}

export function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    switch (max) {
      case rn:
        h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) / 6;
        break;
      case gn:
        h = ((bn - rn) / delta + 2) / 6;
        break;
      default:
        h = ((rn - gn) / delta + 4) / 6;
        break;
    }
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hueToRgb(p: number, q: number, t: number): number {
  let tn = t;
  if (tn < 0) tn += 1;
  if (tn > 1) tn -= 1;
  if (tn < 1 / 6) return p + (q - p) * 6 * tn;
  if (tn < 1 / 2) return q;
  if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
  return p;
}

export function hslToHex({ h, s, l }: Hsl): string {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  if (sn === 0) {
    const v = Math.round(ln * 255);
    return rgbToHex({ r: v, g: v, b: v });
  }

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return rgbToHex({
    r: hueToRgb(p, q, hn + 1 / 3) * 255,
    g: hueToRgb(p, q, hn) * 255,
    b: hueToRgb(p, q, hn - 1 / 3) * 255,
  });
}

function linearizeChannel(channel: number): number {
  const s = channel / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b)
  );
}

export function getContrastRatio(fg: string, bg: string): number {
  const l1 = getRelativeLuminance(fg);
  const l2 = getRelativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Floors to 1 decimal place so a ratio like 4.47 never prints as a misleading "4.5:1". */
export function formatRatio(ratio: number): string {
  const floored = Math.floor(ratio * 10 + 1e-9) / 10;
  return `${floored.toFixed(1)}:1`;
}

export function evaluateWcag(ratio: number): ContrastResult {
  if (ratio >= 7) {
    return { ratio, level: 'AAA', passesAA: true, passesAALarge: true };
  }
  if (ratio >= 4.5) {
    return { ratio, level: 'AA', passesAA: true, passesAALarge: true };
  }
  if (ratio >= 3) {
    return { ratio, level: 'AA Large', passesAA: false, passesAALarge: true };
  }
  return { ratio, level: 'Fail', passesAA: false, passesAALarge: false };
}

export function softBadgeAlpha(mode: ThemeMode, isAccent = false): number {
  if (mode === 'dark') return isAccent ? 0.14 : 0.12;
  return isAccent ? 0.1 : 0.09;
}

export const CONTRAST_PAIRS: ReadonlyArray<{
  id: string;
  label: string;
  fgKey: ColorRoleKey;
  bgKey: ColorRoleKey;
  minRatio: number;
  softTint?: 'primary' | 'accent' | 'semantic';
}> = [
  { id: 'text-bg', label: 'Text / Canvas', fgKey: 'text', bgKey: 'bg', minRatio: 4.5 },
  { id: 'text-surface', label: 'Text / Surface', fgKey: 'text', bgKey: 'surface', minRatio: 4.5 },
  { id: 'muted-surface', label: 'Muted / Surface', fgKey: 'textMuted', bgKey: 'surface', minRatio: 4.5 },
  { id: 'on-primary', label: 'On Primary / Primary', fgKey: 'primaryText', bgKey: 'primary', minRatio: 4.5 },
  { id: 'primary-surface', label: 'Primary / Surface (UI)', fgKey: 'primary', bgKey: 'surface', minRatio: 3.0 },
  { id: 'accent-soft', label: 'Accent / Soft Pill', fgKey: 'accent', bgKey: 'surface', minRatio: 4.5, softTint: 'accent' },
  { id: 'success-soft', label: 'Success / Soft Pill', fgKey: 'success', bgKey: 'surface', minRatio: 4.5, softTint: 'semantic' },
  { id: 'danger-soft', label: 'Danger / Soft Alert', fgKey: 'danger', bgKey: 'surface', minRatio: 4.5, softTint: 'semantic' },
];

export function auditPalette(roles: ColorRoles, mode: ThemeMode = 'light'): ContrastCheckItem[] {
  return CONTRAST_PAIRS.map((pair) => {
    const fg = roles[pair.fgKey];
    const baseBg = roles[pair.bgKey];
    const alpha = pair.softTint ? softBadgeAlpha(mode, pair.softTint === 'accent') : undefined;
    const bg = alpha !== undefined ? blendHexOver(fg, baseBg, alpha) : baseBg;
    const ratio = getContrastRatio(fg, bg);
    return {
      id: pair.id,
      label: pair.label,
      fgKey: pair.fgKey,
      bgKey: pair.bgKey,
      fg,
      bg,
      bgAlpha: alpha,
      minRatio: pair.minRatio,
      result: evaluateWcag(ratio),
    };
  });
}

export function autoFixContrast(fg: string, bg: string, minRatio = 4.5): string {
  const normFg = normalizeHex(fg) ?? '#111111';
  const normBg = normalizeHex(bg) ?? '#ffffff';
  if (getContrastRatio(normFg, normBg) >= minRatio) {
    return normFg;
  }

  const fgHsl = rgbToHsl(hexToRgb(normFg));
  const bgLum = getRelativeLuminance(normBg);

  const searchDirection = (dir: 1 | -1): { hex: string; ratio: number } => {
    let bestHex = dir === 1 ? '#ffffff' : '#000000';
    let bestRatio = getContrastRatio(bestHex, normBg);

    for (let step = 0; step <= 100; step++) {
      const candidateL = dir === 1
        ? fgHsl.l + ((100 - fgHsl.l) * step) / 100
        : fgHsl.l - (fgHsl.l * step) / 100;
      const candidate = hslToHex({ h: fgHsl.h, s: fgHsl.s, l: candidateL });
      const ratio = getContrastRatio(candidate, normBg);
      if (ratio >= minRatio) {
        return { hex: candidate, ratio };
      }
      if (ratio > bestRatio) {
        bestHex = candidate;
        bestRatio = ratio;
      }
    }
    return { hex: bestHex, ratio: bestRatio };
  };

  // True WCAG black/white contrast crossover is at luminance ~0.179.
  const preferredDir: 1 | -1 = bgLum < 0.179 ? 1 : -1;
  const primaryAttempt = searchDirection(preferredDir);
  if (primaryAttempt.ratio >= minRatio) return primaryAttempt.hex;

  const fallbackAttempt = searchDirection(preferredDir === 1 ? -1 : 1);
  return fallbackAttempt.ratio > primaryAttempt.ratio ? fallbackAttempt.hex : primaryAttempt.hex;
}

function autoFixAgainstSoftBg(fg: string, surface: string, alpha: number, minRatio = 4.5): string {
  const normFg = normalizeHex(fg) ?? '#111111';
  const normSurface = normalizeHex(surface) ?? '#ffffff';
  if (getContrastRatio(normFg, blendHexOver(normFg, normSurface, alpha)) >= minRatio) {
    return normFg;
  }
  const fgHsl = rgbToHsl(hexToRgb(normFg));
  const bgLum = getRelativeLuminance(normSurface);
  const dirs: ReadonlyArray<1 | -1> = bgLum < 0.179 ? [1, -1] : [-1, 1];
  let bestHex = normFg;
  let bestRatio = getContrastRatio(normFg, blendHexOver(normFg, normSurface, alpha));
  for (const dir of dirs) {
    for (let step = 0; step <= 100; step++) {
      const l = dir === 1 ? fgHsl.l + ((100 - fgHsl.l) * step) / 100 : fgHsl.l - (fgHsl.l * step) / 100;
      const cand = hslToHex({ h: fgHsl.h, s: fgHsl.s, l });
      const ratio = getContrastRatio(cand, blendHexOver(cand, normSurface, alpha));
      if (ratio >= minRatio) return cand;
      if (ratio > bestRatio) {
        bestHex = cand;
        bestRatio = ratio;
      }
    }
  }
  return bestHex;
}

function autoFixAgainstBoth(fg: string, bgA: string, bgB: string, minRatio = 4.5): string {
  const normFg = normalizeHex(fg) ?? '#111111';
  const normA = normalizeHex(bgA) ?? '#ffffff';
  const normB = normalizeHex(bgB) ?? '#ffffff';
  const minCurrent = Math.min(getContrastRatio(normFg, normA), getContrastRatio(normFg, normB));
  if (minCurrent >= minRatio) return normFg;

  const fgHsl = rgbToHsl(hexToRgb(normFg));
  let bestHex = normFg;
  let bestMin = minCurrent;
  for (let l = 0; l <= 100; l++) {
    const cand = hslToHex({ h: fgHsl.h, s: fgHsl.s, l });
    const score = Math.min(getContrastRatio(cand, normA), getContrastRatio(cand, normB));
    if (score >= minRatio && (bestMin < minRatio || Math.abs(l - fgHsl.l) < Math.abs(rgbToHsl(hexToRgb(bestHex)).l - fgHsl.l))) {
      bestHex = cand;
      bestMin = score;
    } else if (bestMin < minRatio && score > bestMin) {
      bestHex = cand;
      bestMin = score;
    }
  }
  return bestHex;
}

export function pickReadableTextOn(bg: string): string {
  const darkRatio = getContrastRatio('#111214', bg);
  const lightRatio = getContrastRatio('#ffffff', bg);
  if (lightRatio >= darkRatio) return '#ffffff';
  return darkRatio >= 4.5 ? '#111214' : '#000000';
}

export function fixContrastPairInPalette(
  roles: ColorRoles,
  fgKey: ColorRoleKey,
  bgKey: ColorRoleKey,
  minRatio: number,
  mode: ThemeMode,
): ColorRoles {
  const next: ColorRoles = { ...roles };
  if (fgKey === 'accent') {
    next.accent = autoFixAgainstSoftBg(next.accent, next.surface, softBadgeAlpha(mode, true), minRatio);
    return next;
  }
  if (fgKey === 'success' || fgKey === 'danger' || fgKey === 'warning') {
    next[fgKey] = autoFixAgainstSoftBg(next[fgKey], next.surface, softBadgeAlpha(mode, false), minRatio);
    return next;
  }
  next[fgKey] = autoFixContrast(next[fgKey], next[bgKey], minRatio);
  // Keep primaryText readable whenever primary itself is adjusted.
  if (fgKey === 'primary' && getContrastRatio(next.primaryText, next.primary) < 4.5) {
    next.primaryText = autoFixContrast(pickReadableTextOn(next.primary), next.primary, 4.5);
  }
  return next;
}

export function fixAllPaletteContrast(roles: ColorRoles, mode: ThemeMode = 'light'): ColorRoles {
  const next: ColorRoles = { ...roles };
  next.text = autoFixAgainstBoth(next.text, next.bg, next.surface, 4.5);
  next.textMuted = autoFixContrast(next.textMuted, next.surface, 4.5);
  next.primary = autoFixContrast(next.primary, next.surface, 3.0);
  next.primaryText = autoFixContrast(pickReadableTextOn(next.primary), next.primary, 4.5);
  next.accent = autoFixAgainstSoftBg(next.accent, next.surface, softBadgeAlpha(mode, true), 4.5);
  next.success = autoFixAgainstSoftBg(next.success, next.surface, softBadgeAlpha(mode, false), 4.5);
  next.danger = autoFixAgainstSoftBg(next.danger, next.surface, softBadgeAlpha(mode, false), 4.5);
  return next;
}

export function deriveOppositeAccent(hex: string, targetMode: ThemeMode): string {
  const hsl = rgbToHsl(hexToRgb(hex));
  if (targetMode === 'dark') {
    return hslToHex({ h: hsl.h, s: Math.min(72, Math.max(35, hsl.s)), l: Math.max(64, Math.min(76, 100 - hsl.l + 18)) });
  }
  return hslToHex({ h: hsl.h, s: Math.min(76, Math.max(38, hsl.s)), l: Math.max(30, Math.min(42, 100 - hsl.l - 10)) });
}

export function generateRandomFlatPalette(rng: () => number = Math.random): Record<ThemeMode, ColorRoles> {
  const baseHue = Math.floor(rng() * 360);
  const accentHue = (baseHue + 120 + Math.floor(rng() * 80)) % 360;
  const neutralSat = 8 + Math.floor(rng() * 10);
  const brandSat = 48 + Math.floor(rng() * 24);
  const accentSat = 34 + Math.floor(rng() * 24);

  const lightPrimary = autoFixContrast(
    hslToHex({ h: baseHue, s: brandSat, l: 38 }),
    '#ffffff',
    4.5,
  );
  const darkSurface = hslToHex({ h: baseHue, s: neutralSat + 2, l: 11 });
  const darkPrimary = autoFixContrast(
    hslToHex({ h: baseHue, s: Math.min(70, brandSat), l: 68 }),
    darkSurface,
    4.5,
  );

  const light: ColorRoles = {
    bg: hslToHex({ h: baseHue, s: neutralSat, l: 96 }),
    surface: '#ffffff',
    surfaceAlt: hslToHex({ h: baseHue, s: neutralSat, l: 91 }),
    border: hslToHex({ h: baseHue, s: neutralSat + 2, l: 82 }),
    text: hslToHex({ h: baseHue, s: neutralSat + 4, l: 11 }),
    textMuted: autoFixContrast(hslToHex({ h: baseHue, s: neutralSat, l: 36 }), '#ffffff', 4.7),
    primary: lightPrimary,
    primaryText: pickReadableTextOn(lightPrimary),
    accent: autoFixAgainstSoftBg(hslToHex({ h: accentHue, s: accentSat, l: 34 }), '#ffffff', softBadgeAlpha('light', true), 4.6),
    danger: '#b42318',
    success: '#146632',
    warning: '#92400e',
  };

  const dark: ColorRoles = {
    bg: hslToHex({ h: baseHue, s: neutralSat + 2, l: 7 }),
    surface: darkSurface,
    surfaceAlt: hslToHex({ h: baseHue, s: neutralSat + 2, l: 16 }),
    border: hslToHex({ h: baseHue, s: neutralSat + 2, l: 24 }),
    text: hslToHex({ h: baseHue, s: neutralSat, l: 94 }),
    textMuted: autoFixContrast(hslToHex({ h: baseHue, s: neutralSat, l: 68 }), darkSurface, 4.7),
    primary: darkPrimary,
    primaryText: pickReadableTextOn(darkPrimary),
    accent: autoFixAgainstSoftBg(hslToHex({ h: accentHue, s: Math.min(62, accentSat + 4), l: 68 }), darkSurface, softBadgeAlpha('dark', true), 4.6),
    danger: '#f5847b',
    success: '#68cc8e',
    warning: '#ebb25c',
  };

  return { light, dark };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}
