import {
  ALLOWED_BORDER_STYLES,
  ALLOWED_COLOR_FORMATS,
  ALLOWED_ELEVATION_MODES,
  ALLOWED_MOTION_PRESETS,
  ALLOWED_SPACING_BASES,
  ALLOWED_TOKEN_TARGETS,
  BOUNDS,
  COLOR_ROLE_KEYS,
  type ColorRoles,
  type DesignSystemState,
} from '../types/tokens';
import { createDefaultState, PRESETS } from '../data/presets';
import { isAllowedFontId } from '../data/fonts';
import { normalizeHex } from './color';

const BIDI_AND_ZW_CODES = new Set<number>([
  0x061c, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f,
  0x2028, 0x2029, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e,
  0x2066, 0x2067, 0x2068, 0x2069, 0xfeff,
]);

function stripControlChars(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    // Drop lone UTF-16 surrogates so JSON/YAML/UTF-8 stay valid.
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < input.length ? input.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        out += input[i]! + input[i + 1]!;
        i++;
      }
      continue;
    }
    if (code >= 0xdc00 && code <= 0xdfff) continue;

    if (
      code <= 0x1f ||
      (code >= 0x7f && code <= 0x9f) ||
      BIDI_AND_ZW_CODES.has(code)
    ) {
      out += ' ';
    } else {
      out += input[i];
    }
  }
  return out;
}

function sliceByCodePoints(input: string, maxLen: number): string {
  return Array.from(input).slice(0, maxLen).join('');
}

export function sanitizeSystemName(raw: string): string {
  const cleaned = stripControlChars(raw)
    .replaceAll('---', ' ')
    .replaceAll('/*', ' ')
    .replaceAll('*/', ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const sliced = sliceByCodePoints(cleaned, BOUNDS.nameMaxLen).trim();
  return sliced || 'Untitled System';
}

export function sanitizeSystemNameDraft(raw: string): string {
  return sliceByCodePoints(stripControlChars(raw), BOUNDS.nameMaxLen);
}

export function escapeCssComment(raw: string): string {
  return stripControlChars(raw)
    .replaceAll('*/', '* /')
    .replaceAll('/*', '/ *')
    .replace(/\s+/g, ' ')
    .trim();
}

export function escapeMarkdownHeading(raw: string): string {
  return stripControlChars(raw)
    .replace(/([\\`[\]<>#*_~])/g, '\\$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizeCssPrefix(raw: string): string {
  const lower = raw.toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/--+/g, '-');
  const trimmed = lower.replace(/^-+/, '').replace(/-+$/, '').slice(0, BOUNDS.prefixMaxLen).replace(/-+$/, '');
  if (!trimmed) return '';
  if (!/^[a-z]/.test(trimmed)) {
    return trimmed.replace(/^[^a-z]+/, '').slice(0, BOUNDS.prefixMaxLen).replace(/-+$/, '');
  }
  return trimmed;
}

const RESERVED_WINDOWS_STEM = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

export function slugify(raw: string): string {
  const normalized = stripControlChars(raw)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '')
    .slice(0, BOUNDS.slugMaxLen)
    .replace(/-+$/, '');
  if (!normalized) return 'design-system';
  if (RESERVED_WINDOWS_STEM.test(normalized)) {
    return `${normalized}-system`;
  }
  return normalized;
}

export function quoteYamlString(raw: string): string {
  const safe = stripControlChars(raw)
    .replaceAll('---', '- - -')
    .replace(/^\s*\.\.\.\s*$/, '. . .')
    .trim();
  return JSON.stringify(safe)
    .replaceAll('\u0085', '\\u0085')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOwn(obj: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function getOwn(obj: Record<string, unknown> | null, key: string): unknown {
  return obj && hasOwn(obj, key) ? obj[key] : undefined;
}

function sanitizeRoles(raw: unknown, fallback: ColorRoles): ColorRoles {
  const next: ColorRoles = { ...fallback };
  if (!isPlainRecord(raw)) return next;
  for (const key of COLOR_ROLE_KEYS) {
    const val = getOwn(raw, key);
    if (typeof val === 'string') {
      const normalized = normalizeHex(val);
      if (normalized) next[key] = normalized;
    }
  }
  return next;
}

function pickOne<T>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

const PRESET_ID_SET = new Set(PRESETS.map((p) => p.id));

export function sanitizeState(input: unknown): DesignSystemState {
  const base = createDefaultState();
  if (!isPlainRecord(input)) return base;

  const rawName = getOwn(input, 'name');
  const name = typeof rawName === 'string' ? sanitizeSystemName(rawName) : base.name;

  const rawMode = getOwn(input, 'mode');
  const mode = rawMode === 'dark' || rawMode === 'light' ? rawMode : base.mode;

  const rawPresetId = getOwn(input, 'activePresetId');
  const activePresetId =
    typeof rawPresetId === 'string' && PRESET_ID_SET.has(rawPresetId)
      ? rawPresetId
      : rawPresetId === null
        ? null
        : base.activePresetId;

  const rawPalettes = getOwn(input, 'palettes');
  const palettesObj = isPlainRecord(rawPalettes) ? rawPalettes : null;
  const palettes = {
    light: sanitizeRoles(getOwn(palettesObj, 'light'), base.palettes.light),
    dark: sanitizeRoles(getOwn(palettesObj, 'dark'), base.palettes.dark),
  };

  const rawShape = getOwn(input, 'shape');
  const shapeObj = isPlainRecord(rawShape) ? rawShape : null;
  const rawRadius = getOwn(shapeObj, 'radius');
  const radiusObj = isPlainRecord(rawRadius) ? rawRadius : null;

  const rawLinked = getOwn(radiusObj, 'linked');
  const shape = {
    radius: {
      sm: Math.round(clampNumber(getOwn(radiusObj, 'sm'), BOUNDS.radiusMin, BOUNDS.radiusMax, base.shape.radius.sm)),
      md: Math.round(clampNumber(getOwn(radiusObj, 'md'), BOUNDS.radiusMin, BOUNDS.radiusMax, base.shape.radius.md)),
      lg: Math.round(clampNumber(getOwn(radiusObj, 'lg'), BOUNDS.radiusMin, BOUNDS.radiusMax, base.shape.radius.lg)),
      full: Math.round(clampNumber(getOwn(radiusObj, 'full'), BOUNDS.radiusFullMin, BOUNDS.radiusFullMax, base.shape.radius.full)),
      linked: typeof rawLinked === 'boolean' ? rawLinked : base.shape.radius.linked,
    },
    borderWidth:
      Math.round(
        clampNumber(
          getOwn(shapeObj, 'borderWidth'),
          BOUNDS.borderWidthMin,
          BOUNDS.borderWidthMax,
          base.shape.borderWidth,
        ) * 2,
      ) / 2,
    borderStyle: pickOne(getOwn(shapeObj, 'borderStyle'), ALLOWED_BORDER_STYLES, base.shape.borderStyle),
    elevation: pickOne(getOwn(shapeObj, 'elevation'), ALLOWED_ELEVATION_MODES, base.shape.elevation),
    spacingBase: pickOne(getOwn(shapeObj, 'spacingBase'), ALLOWED_SPACING_BASES, base.shape.spacingBase),
    motion: pickOne(getOwn(shapeObj, 'motion'), ALLOWED_MOTION_PRESETS, base.shape.motion ?? 'standard'),
  };

  const rawTypo = getOwn(input, 'typography');
  const typoObj = isPlainRecord(rawTypo) ? rawTypo : null;
  const rawDisplayFont = getOwn(typoObj, 'displayFont');
  const rawBodyFont = getOwn(typoObj, 'bodyFont');
  const rawMonoFont = getOwn(typoObj, 'monoFont');

  const typography = {
    displayFont: isAllowedFontId(rawDisplayFont) ? rawDisplayFont : base.typography.displayFont,
    bodyFont: isAllowedFontId(rawBodyFont) ? rawBodyFont : base.typography.bodyFont,
    monoFont: isAllowedFontId(rawMonoFont) ? rawMonoFont : base.typography.monoFont,
    baseSize: Math.round(clampNumber(getOwn(typoObj, 'baseSize'), BOUNDS.baseSizeMin, BOUNDS.baseSizeMax, base.typography.baseSize)),
    scaleRatio: Number(clampNumber(getOwn(typoObj, 'scaleRatio'), BOUNDS.scaleRatioMin, BOUNDS.scaleRatioMax, base.typography.scaleRatio).toFixed(3)),
    headingWeight: Math.round(clampNumber(getOwn(typoObj, 'headingWeight'), BOUNDS.headingWeightMin, BOUNDS.headingWeightMax, base.typography.headingWeight) / 100) * 100,
    bodyWeight: Math.round(clampNumber(getOwn(typoObj, 'bodyWeight'), BOUNDS.bodyWeightMin, BOUNDS.bodyWeightMax, base.typography.bodyWeight) / 100) * 100,
    lineHeight: Number(clampNumber(getOwn(typoObj, 'lineHeight'), BOUNDS.lineHeightMin, BOUNDS.lineHeightMax, base.typography.lineHeight).toFixed(2)),
    headingTracking: Number(clampNumber(getOwn(typoObj, 'headingTracking'), BOUNDS.trackingMin, BOUNDS.trackingMax, base.typography.headingTracking).toFixed(3)),
    measureCh: Math.round(clampNumber(getOwn(typoObj, 'measureCh'), BOUNDS.measureMin, BOUNDS.measureMax, base.typography.measureCh ?? 65)),
  };

  const rawExport = getOwn(input, 'exportOptions');
  const exportObj = isPlainRecord(rawExport) ? rawExport : null;
  const rawPrefix = getOwn(exportObj, 'cssPrefix');
  const rawMedia = getOwn(exportObj, 'includeColorSchemeMedia');
  const rawHelpers = getOwn(exportObj, 'includeUtilityHelpers');
  const rawComments = getOwn(exportObj, 'includeComments');
  const rawAgent = getOwn(exportObj, 'includeAgentInstructions');
  const rawEmbed = getOwn(exportObj, 'embedCssTokens');
  const rawTarget = getOwn(exportObj, 'tokenTarget');
  const rawColorFormat = getOwn(exportObj, 'colorFormat');

  const exportOptions = {
    cssPrefix: typeof rawPrefix === 'string' ? sanitizeCssPrefix(rawPrefix) : base.exportOptions.cssPrefix,
    includeColorSchemeMedia: typeof rawMedia === 'boolean' ? rawMedia : base.exportOptions.includeColorSchemeMedia,
    includeUtilityHelpers: typeof rawHelpers === 'boolean' ? rawHelpers : base.exportOptions.includeUtilityHelpers,
    includeComments: typeof rawComments === 'boolean' ? rawComments : base.exportOptions.includeComments,
    includeAgentInstructions: typeof rawAgent === 'boolean' ? rawAgent : base.exportOptions.includeAgentInstructions,
    embedCssTokens: typeof rawEmbed === 'boolean' ? rawEmbed : base.exportOptions.embedCssTokens,
    tokenTarget: pickOne(rawTarget, ALLOWED_TOKEN_TARGETS, base.exportOptions.tokenTarget),
    colorFormat: pickOne(rawColorFormat, ALLOWED_COLOR_FORMATS, base.exportOptions.colorFormat),
  };

  return {
    name,
    mode,
    activePresetId,
    palettes,
    shape,
    typography,
    exportOptions,
  };
}

export function cssVarName(name: string, prefix: string): string {
  const safePrefix = sanitizeCssPrefix(prefix);
  return safePrefix ? `--${safePrefix}-${name}` : `--${name}`;
}
