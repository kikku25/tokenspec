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

export interface Oklab {
  L: number;
  a: number;
  b: number;
}

export interface Oklch {
  L: number;
  C: number;
  H: number;
}

export type WcagLevel = 'AAA' | 'AA' | 'AA Large' | 'Fail';

export interface ContrastResult {
  ratio: number;
  apcaLc: number;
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
  bgAlpha?: number;
  minRatio: number;
  isNonText?: boolean;
  result: ContrastResult;
}

export const RAMP_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type RampStep = (typeof RAMP_STEPS)[number];
export type ChromaCurve = 'flat' | 'muted' | 'vivid';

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

/* OKLab / OKLCH (Björn Ottosson) */

function linearizeChannel(channel: number): number {
  const s = channel / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function unlinearizeChannel(v: number): number {
  const c = Math.max(0, Math.min(1, v));
  return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
}

export function hexToOklab(hex: string): Oklab {
  const { r, g, b } = hexToRgb(hex);
  const lr = linearizeChannel(r);
  const lg = linearizeChannel(g);
  const lb = linearizeChannel(b);

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

function oklabToLinearRgb({ L, a, b }: Oklab): { r: number; g: number; b: number } {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}

function inSrgbGamut(rgb: { r: number; g: number; b: number }): boolean {
  const eps = -0.0005;
  const hi = 1.0005;
  return rgb.r >= eps && rgb.r <= hi && rgb.g >= eps && rgb.g <= hi && rgb.b >= eps && rgb.b <= hi;
}

export function hexToOklch(hex: string): Oklch {
  const { L, a, b } = hexToOklab(hex);
  const C = Math.hypot(a, b);
  let H = (Math.atan2(b, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { L, C: C < 0.0002 ? 0 : C, H: C < 0.0002 ? 0 : H };
}

export function oklchToHex({ L, C, H }: Oklch): string {
  const safeL = Number.isFinite(L) ? L : 0.5;
  const safeC = Number.isFinite(C) ? Math.min(0.4, Math.max(0, C)) : 0;
  const safeH = Number.isFinite(H) ? H : 0;
  const clampedL = Math.max(0, Math.min(1, safeL));
  const rad = ((((safeH % 360) + 360) % 360) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // Binary-search chroma down into the sRGB gamut while preserving L and hue.
  let targetC = safeC;
  let rgb = oklabToLinearRgb({ L: clampedL, a: targetC * cos, b: targetC * sin });
  if (!inSrgbGamut(rgb)) {
    let lo = 0;
    let hi = targetC;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      const cand = oklabToLinearRgb({ L: clampedL, a: mid * cos, b: mid * sin });
      if (inSrgbGamut(cand)) {
        lo = mid;
        rgb = cand;
      } else {
        hi = mid;
      }
    }
    targetC = lo;
    rgb = oklabToLinearRgb({ L: clampedL, a: targetC * cos, b: targetC * sin });
  }

  return rgbToHex({
    r: unlinearizeChannel(rgb.r) * 255,
    g: unlinearizeChannel(rgb.g) * 255,
    b: unlinearizeChannel(rgb.b) * 255,
  });
}

export function formatOklch(hex: string): string {
  const { L, C, H } = hexToOklch(hex);
  const lPct = (L * 100).toFixed(1).replace(/\.0$/, '');
  const cVal = C.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') || '0';
  const hVal = C < 0.001 ? '0' : H.toFixed(1).replace(/\.0$/, '');
  return `oklch(${lPct}% ${cVal} ${hVal})`;
}

export function oklabDistance(hexA: string, hexB: string): number {
  const a = hexToOklab(hexA);
  const b = hexToOklab(hexB);
  return Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);
}

const SCALE_LIGHTNESS: Record<RampStep, number> = {
  50: 0.975,
  100: 0.942,
  200: 0.88,
  300: 0.79,
  400: 0.69,
  500: 0.585,
  600: 0.485,
  700: 0.395,
  800: 0.315,
  900: 0.245,
  950: 0.175,
};

const CHROMA_FACTORS: Record<ChromaCurve, Record<RampStep, number>> = {
  flat: { 50: 0.12, 100: 0.22, 200: 0.42, 300: 0.68, 400: 0.88, 500: 1, 600: 0.96, 700: 0.84, 800: 0.68, 900: 0.52, 950: 0.38 },
  muted: { 50: 0.08, 100: 0.16, 200: 0.3, 300: 0.5, 400: 0.68, 500: 0.78, 600: 0.75, 700: 0.64, 800: 0.5, 900: 0.36, 950: 0.26 },
  vivid: { 50: 0.16, 100: 0.32, 200: 0.58, 300: 0.85, 400: 1.05, 500: 1.15, 600: 1.1, 700: 0.96, 800: 0.8, 900: 0.62, 950: 0.45 },
};

export function generateOklchScale(seedHex: string, curve: ChromaCurve = 'flat'): Record<RampStep, string> {
  const seed = hexToOklch(seedHex);
  const factors = CHROMA_FACTORS[curve];
  const baseC = Math.min(0.24, Math.max(0.008, seed.C));
  const out = {} as Record<RampStep, string>;
  for (const step of RAMP_STEPS) {
    const L = SCALE_LIGHTNESS[step];
    const C = seed.C < 0.005 ? seed.C : baseC * factors[step];
    out[step] = oklchToHex({ L, C, H: seed.H });
  }
  return out;
}

/* WCAG 2.x luminance + APCA 0.0.98G-4g approximation */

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

/** APCA W3 0.0.98G-4g contrast (signed Lc: positive = dark text on light bg, negative = light on dark). */
export function getApcaLc(fgHex: string, bgHex: string): number {
  const lum = (hex: string) => {
    const { r, g, b } = hexToRgb(hex);
    return (
      0.2126729 * (r / 255) ** 2.4 +
      0.7151522 * (g / 255) ** 2.4 +
      0.072175 * (b / 255) ** 2.4
    );
  };
  let Ytxt = lum(fgHex);
  let Ybg = lum(bgHex);
  const blkThrs = 0.022;
  const blkClmp = 1.414;
  if (Ytxt < blkThrs) Ytxt += (blkThrs - Ytxt) ** blkClmp;
  if (Ybg < blkThrs) Ybg += (blkThrs - Ybg) ** blkClmp;
  if (Math.abs(Ybg - Ytxt) < 0.0005) return 0;

  let sapc = 0;
  let output = 0;
  if (Ybg > Ytxt) {
    sapc = (Ybg ** 0.56 - Ytxt ** 0.57) * 1.14;
    output = sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  } else {
    sapc = (Ybg ** 0.65 - Ytxt ** 0.62) * 1.14;
    output = sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
  }
  return Math.round(output * 10) / 10;
}

/** Floors to 1 decimal place so a ratio like 4.47 never prints as a misleading "4.5:1". */
export function formatRatio(ratio: number): string {
  const floored = Math.floor(ratio * 10 + 1e-9) / 10;
  return `${floored.toFixed(1)}:1`;
}

export function formatApca(lc: number): string {
  return `Lc ${Math.round(Math.abs(lc))}`;
}

export function evaluateWcag(ratio: number, apcaLc = 0): ContrastResult {
  if (ratio >= 7) {
    return { ratio, apcaLc, level: 'AAA', passesAA: true, passesAALarge: true };
  }
  if (ratio >= 4.5) {
    return { ratio, apcaLc, level: 'AA', passesAA: true, passesAALarge: true };
  }
  if (ratio >= 3) {
    return { ratio, apcaLc, level: 'AA Large', passesAA: false, passesAALarge: true };
  }
  return { ratio, apcaLc, level: 'Fail', passesAA: false, passesAALarge: false };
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
  isNonText?: boolean;
}> = [
  { id: 'text-bg', label: 'Text / Canvas', fgKey: 'text', bgKey: 'bg', minRatio: 4.5 },
  { id: 'text-surface', label: 'Text / Surface', fgKey: 'text', bgKey: 'surface', minRatio: 4.5 },
  { id: 'text-surface-alt', label: 'Text / Input Fill', fgKey: 'text', bgKey: 'surfaceAlt', minRatio: 4.5 },
  { id: 'muted-surface', label: 'Muted / Surface', fgKey: 'textMuted', bgKey: 'surface', minRatio: 4.5 },
  { id: 'muted-bg', label: 'Muted / Canvas', fgKey: 'textMuted', bgKey: 'bg', minRatio: 4.5 },
  { id: 'on-primary', label: 'On Primary / Primary', fgKey: 'primaryText', bgKey: 'primary', minRatio: 4.5 },
  { id: 'primary-surface', label: 'Primary / Surface (UI)', fgKey: 'primary', bgKey: 'surface', minRatio: 3.0, isNonText: true },
  { id: 'accent-soft', label: 'Accent / Soft Pill', fgKey: 'accent', bgKey: 'surface', minRatio: 4.5, softTint: 'accent' },
  { id: 'success-soft', label: 'Success / Soft Pill', fgKey: 'success', bgKey: 'surface', minRatio: 4.5, softTint: 'semantic' },
  { id: 'warning-soft', label: 'Warning / Soft Pill', fgKey: 'warning', bgKey: 'surface', minRatio: 4.5, softTint: 'semantic' },
  { id: 'danger-soft', label: 'Danger / Soft Alert', fgKey: 'danger', bgKey: 'surface', minRatio: 4.5, softTint: 'semantic' },
];

export function auditPalette(roles: ColorRoles, mode: ThemeMode = 'light'): ContrastCheckItem[] {
  return CONTRAST_PAIRS.map((pair) => {
    const fg = roles[pair.fgKey];
    const baseBg = roles[pair.bgKey];
    const alpha = pair.softTint ? softBadgeAlpha(mode, pair.softTint === 'accent') : undefined;
    const bg = alpha !== undefined ? blendHexOver(fg, baseBg, alpha) : baseBg;
    const ratio = getContrastRatio(fg, bg);
    const apcaLc = getApcaLc(fg, bg);
    return {
      id: pair.id,
      label: pair.label,
      fgKey: pair.fgKey,
      bgKey: pair.bgKey,
      fg,
      bg,
      bgAlpha: alpha,
      minRatio: pair.minRatio,
      isNonText: pair.isNonText,
      result: evaluateWcag(ratio, apcaLc),
    };
  });
}

export function autoFixContrast(fg: string, bg: string, minRatio = 4.5): string {
  const normFg = normalizeHex(fg) ?? '#111111';
  const normBg = normalizeHex(bg) ?? '#ffffff';
  if (getContrastRatio(normFg, normBg) >= minRatio) {
    return normFg;
  }

  const fgLch = hexToOklch(normFg);
  const bgLum = getRelativeLuminance(normBg);

  const searchDirection = (dir: 1 | -1): { hex: string; ratio: number } => {
    let bestHex = dir === 1 ? '#ffffff' : '#000000';
    let bestRatio = getContrastRatio(bestHex, normBg);

    for (let step = 0; step <= 100; step++) {
      const candidateL = dir === 1
        ? fgLch.L + ((1 - fgLch.L) * step) / 100
        : fgLch.L - (fgLch.L * step) / 100;
      const candidate = oklchToHex({ L: candidateL, C: fgLch.C, H: fgLch.H });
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

  const preferredDir: 1 | -1 = bgLum < 0.179 ? 1 : -1;
  const primaryAttempt = searchDirection(preferredDir);
  if (primaryAttempt.ratio >= minRatio) return primaryAttempt.hex;

  const fallbackAttempt = searchDirection(preferredDir === 1 ? -1 : 1);
  return fallbackAttempt.ratio > primaryAttempt.ratio ? fallbackAttempt.hex : primaryAttempt.hex;
}

export function autoFixAgainstSoftBg(fg: string, surface: string, alpha: number, minRatio = 4.5): string {
  const normFg = normalizeHex(fg) ?? '#111111';
  const normSurface = normalizeHex(surface) ?? '#ffffff';
  if (getContrastRatio(normFg, blendHexOver(normFg, normSurface, alpha)) >= minRatio) {
    return normFg;
  }
  const fgLch = hexToOklch(normFg);
  const bgLum = getRelativeLuminance(normSurface);
  const dirs: ReadonlyArray<1 | -1> = bgLum < 0.179 ? [1, -1] : [-1, 1];
  let bestHex = normFg;
  let bestRatio = getContrastRatio(normFg, blendHexOver(normFg, normSurface, alpha));
  for (const dir of dirs) {
    for (let step = 0; step <= 100; step++) {
      const L = dir === 1 ? fgLch.L + ((1 - fgLch.L) * step) / 100 : fgLch.L - (fgLch.L * step) / 100;
      const cand = oklchToHex({ L, C: fgLch.C, H: fgLch.H });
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

function autoFixAgainstMany(fg: string, bgs: readonly string[], minRatio = 4.5): string {
  const normFg = normalizeHex(fg) ?? '#111111';
  const normBgs = bgs.map((b) => normalizeHex(b) ?? '#ffffff');
  const minCurrent = Math.min(...normBgs.map((b) => getContrastRatio(normFg, b)));
  if (minCurrent >= minRatio) return normFg;

  const fgLch = hexToOklch(normFg);
  let bestHex = normFg;
  let bestMin = minCurrent;
  let bestDist = Infinity;

  for (let i = 0; i <= 100; i++) {
    const L = i / 100;
    const cand = oklchToHex({ L, C: fgLch.C, H: fgLch.H });
    const score = Math.min(...normBgs.map((b) => getContrastRatio(cand, b)));
    const dist = Math.abs(L - fgLch.L);
    if (score >= minRatio && (bestMin < minRatio || dist < bestDist)) {
      bestHex = cand;
      bestMin = score;
      bestDist = dist;
    } else if (bestMin < minRatio && score > bestMin) {
      bestHex = cand;
      bestMin = score;
      bestDist = dist;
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
  if (fgKey === 'primary' && getContrastRatio(next.primaryText, next.primary) < 4.5) {
    next.primaryText = autoFixContrast(pickReadableTextOn(next.primary), next.primary, 4.5);
  }
  return next;
}

export function fixAllPaletteContrast(roles: ColorRoles, mode: ThemeMode = 'light'): ColorRoles {
  const next: ColorRoles = { ...roles };
  next.text = autoFixAgainstMany(next.text, [next.bg, next.surface, next.surfaceAlt], 4.5);
  next.textMuted = autoFixAgainstMany(next.textMuted, [next.bg, next.surface], 4.5);
  next.primary = autoFixContrast(next.primary, next.surface, 3.0);
  next.primaryText = autoFixContrast(pickReadableTextOn(next.primary), next.primary, 4.5);
  next.accent = autoFixAgainstSoftBg(next.accent, next.surface, softBadgeAlpha(mode, true), 4.5);
  next.success = autoFixAgainstSoftBg(next.success, next.surface, softBadgeAlpha(mode, false), 4.5);
  next.warning = autoFixAgainstSoftBg(next.warning, next.surface, softBadgeAlpha(mode, false), 4.5);
  next.danger = autoFixAgainstSoftBg(next.danger, next.surface, softBadgeAlpha(mode, false), 4.5);
  return next;
}

export function deriveOppositeAccent(hex: string, targetMode: ThemeMode): string {
  const lch = hexToOklch(hex);
  if (targetMode === 'dark') {
    return oklchToHex({ L: Math.max(0.68, Math.min(0.8, lch.L + 0.24)), C: Math.min(0.18, Math.max(0.06, lch.C)), H: lch.H });
  }
  return oklchToHex({ L: Math.max(0.36, Math.min(0.5, lch.L - 0.22)), C: Math.min(0.2, Math.max(0.07, lch.C)), H: lch.H });
}

export function generatePaletteFromSeed(
  primarySeed: string,
  accentSeed?: string,
  base?: Record<ThemeMode, ColorRoles>,
  lockedRoles?: Partial<Record<ThemeMode, Partial<Record<ColorRoleKey, boolean>>>>,
): Record<ThemeMode, ColorRoles> {
  const pLch = hexToOklch(primarySeed);
  const aHue = accentSeed ? hexToOklch(accentSeed).H : (pLch.H + 150) % 360;
  const aC = accentSeed ? Math.min(0.16, Math.max(0.05, hexToOklch(accentSeed).C)) : Math.min(0.14, Math.max(0.06, pLch.C * 0.72));
  const neutralC = Math.min(0.018, Math.max(0.004, pLch.C * 0.1));

  const lightPrimary = autoFixContrast(
    oklchToHex({ L: Math.min(0.52, Math.max(0.36, pLch.L)), C: Math.min(0.2, Math.max(0.06, pLch.C)), H: pLch.H }),
    '#ffffff',
    4.5,
  );
  const darkBg = oklchToHex({ L: 0.175, C: neutralC, H: pLch.H });
  const darkSurface = oklchToHex({ L: 0.215, C: neutralC, H: pLch.H });
  const darkPrimary = autoFixContrast(
    oklchToHex({ L: 0.73, C: Math.min(0.17, Math.max(0.07, pLch.C)), H: pLch.H }),
    darkSurface,
    4.5,
  );

  const generatedLight: ColorRoles = {
    bg: oklchToHex({ L: 0.96, C: neutralC, H: pLch.H }),
    surface: '#ffffff',
    surfaceAlt: oklchToHex({ L: 0.925, C: neutralC * 1.2, H: pLch.H }),
    border: oklchToHex({ L: 0.85, C: neutralC * 1.4, H: pLch.H }),
    text: oklchToHex({ L: 0.2, C: neutralC * 1.3, H: pLch.H }),
    textMuted: autoFixAgainstMany(oklchToHex({ L: 0.44, C: neutralC * 1.1, H: pLch.H }), ['#ffffff', oklchToHex({ L: 0.96, C: neutralC, H: pLch.H })], 4.6),
    primary: lightPrimary,
    primaryText: pickReadableTextOn(lightPrimary),
    accent: autoFixAgainstSoftBg(oklchToHex({ L: 0.44, C: aC, H: aHue }), '#ffffff', softBadgeAlpha('light', true), 4.6),
    danger: '#b42318',
    success: '#146632',
    warning: '#92400e',
  };

  const generatedDark: ColorRoles = {
    bg: darkBg,
    surface: darkSurface,
    surfaceAlt: oklchToHex({ L: 0.275, C: neutralC * 1.2, H: pLch.H }),
    border: oklchToHex({ L: 0.345, C: neutralC * 1.3, H: pLch.H }),
    text: oklchToHex({ L: 0.94, C: neutralC, H: pLch.H }),
    textMuted: autoFixAgainstMany(oklchToHex({ L: 0.72, C: neutralC, H: pLch.H }), [darkBg, darkSurface], 4.6),
    primary: darkPrimary,
    primaryText: pickReadableTextOn(darkPrimary),
    accent: autoFixAgainstSoftBg(oklchToHex({ L: 0.74, C: aC, H: aHue }), darkSurface, softBadgeAlpha('dark', true), 4.6),
    danger: '#f5847b',
    success: '#68cc8e',
    warning: '#ebb25c',
  };

  // Preserve any explicitly locked roles and re-verify unlocked companions against them.
  if (base && lockedRoles) {
    for (const mode of ['light', 'dark'] as const) {
      const locks = lockedRoles[mode];
      const target = mode === 'light' ? generatedLight : generatedDark;
      if (!locks) continue;
      for (const key of Object.keys(locks) as ColorRoleKey[]) {
        if (locks[key]) {
          target[key] = base[mode][key];
        }
      }
      if (!locks.primary) {
        target.primary = autoFixContrast(target.primary, target.surface, 3.0);
      }
      if (!locks.primaryText && getContrastRatio(target.primaryText, target.primary) < 4.5) {
        target.primaryText = autoFixContrast(pickReadableTextOn(target.primary), target.primary, 4.5);
      }
      if (!locks.text) {
        target.text = autoFixAgainstMany(target.text, [target.bg, target.surface, target.surfaceAlt], 4.5);
      }
      if (!locks.textMuted) {
        target.textMuted = autoFixAgainstMany(target.textMuted, [target.bg, target.surface], 4.5);
      }
      const accentAlpha = softBadgeAlpha(mode, true);
      const semanticAlpha = softBadgeAlpha(mode, false);
      if (!locks.accent) target.accent = autoFixAgainstSoftBg(target.accent, target.surface, accentAlpha, 4.5);
      if (!locks.success) target.success = autoFixAgainstSoftBg(target.success, target.surface, semanticAlpha, 4.5);
      if (!locks.warning) target.warning = autoFixAgainstSoftBg(target.warning, target.surface, semanticAlpha, 4.5);
      if (!locks.danger) target.danger = autoFixAgainstSoftBg(target.danger, target.surface, semanticAlpha, 4.5);
    }
  }

  return { light: generatedLight, dark: generatedDark };
}

export function generateRandomFlatPalette(
  rng: () => number = Math.random,
  base?: Record<ThemeMode, ColorRoles>,
  lockedRoles?: Partial<Record<ThemeMode, Partial<Record<ColorRoleKey, boolean>>>>,
): Record<ThemeMode, ColorRoles> {
  const baseHue = Math.floor(rng() * 360);
  const accentHue = (baseHue + 120 + Math.floor(rng() * 80)) % 360;
  const primarySeed = oklchToHex({ L: 0.45, C: 0.1 + rng() * 0.08, H: baseHue });
  const accentSeed = oklchToHex({ L: 0.45, C: 0.08 + rng() * 0.06, H: accentHue });
  return generatePaletteFromSeed(primarySeed, accentSeed, base, lockedRoles);
}

export function deriveHoverHex(hex: string, mode: ThemeMode): string {
  const lch = hexToOklch(hex);
  const delta = mode === 'dark' ? 0.065 : -0.06;
  return oklchToHex({ L: Math.max(0.08, Math.min(0.95, lch.L + delta)), C: lch.C, H: lch.H });
}

export function deriveActiveHex(hex: string, mode: ThemeMode): string {
  const lch = hexToOklch(hex);
  const delta = mode === 'dark' ? -0.05 : -0.11;
  return oklchToHex({ L: Math.max(0.06, Math.min(0.92, lch.L + delta)), C: lch.C, H: lch.H });
}

export function formatColorValue(hex: string, format: 'hex' | 'oklch'): string {
  return format === 'oklch' ? formatOklch(hex) : hex;
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}
