import { COLOR_ROLE_META, type ColorRoles, type DesignSystemState } from '../../types/tokens';
import { normalizeHex, rgbToHex } from '../color';
import { sanitizeState } from '../sanitize';
import type { ImportResult } from './types';

function readDtcgColor(entry: unknown): string | null {
  if (typeof entry !== 'object' || entry === null) return null;
  const val = (entry as Record<string, unknown>).$value;
  if (typeof val === 'string') return normalizeHex(val);
  if (typeof val === 'object' && val !== null) {
    const obj = val as Record<string, unknown>;
    if (typeof obj.hex === 'string') return normalizeHex(obj.hex);
    if (
      (obj.colorSpace === undefined || obj.colorSpace === 'srgb') &&
      Array.isArray(obj.components) &&
      obj.components.length >= 3
    ) {
      const [r, g, b] = obj.components;
      if (
        typeof r === 'number' && Number.isFinite(r) &&
        typeof g === 'number' && Number.isFinite(g) &&
        typeof b === 'number' && Number.isFinite(b)
      ) {
        return rgbToHex({ r: r * 255, g: g * 255, b: b * 255 });
      }
    }
  }
  return null;
}

function readDtcgDimension(entry: unknown): number | null {
  if (typeof entry !== 'object' || entry === null) return null;
  const val = (entry as Record<string, unknown>).$value;
  if (typeof val === 'string') {
    const m = /^([\d.]+)(px|rem)$/.exec(val.trim());
    if (!m) return null;
    const n = Number(m[1]);
    return m[2] === 'rem' ? n * 16 : n;
  }
  if (typeof val === 'object' && val !== null) {
    const obj = val as Record<string, unknown>;
    if (typeof obj.value !== 'number' || !Number.isFinite(obj.value)) return null;
    if (obj.unit === 'px') return obj.value;
    if (obj.unit === 'rem') return obj.value * 16;
    return null;
  }
  return null;
}

export function importFromDtcg(jsonText: string, baseState: DesignSystemState): ImportResult {
  const warnings: string[] = [];
  const matched: string[] = [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return {
      source: 'dtcg',
      state: baseState,
      matched: [],
      warnings: ['Invalid JSON syntax.'],
    };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { source: 'dtcg', state: baseState, matched: [], warnings: ['Expected a JSON object.'] };
  }

  const root = parsed as Record<string, unknown>;
  const colorNode = root.color as Record<string, unknown> | undefined;
  const light: ColorRoles = { ...baseState.palettes.light };
  const dark: ColorRoles = { ...baseState.palettes.dark };

  for (const mode of ['light', 'dark'] as const) {
    const modeNode = colorNode?.[mode] as Record<string, unknown> | undefined;
    if (!modeNode || typeof modeNode !== 'object') continue;
    const target = mode === 'light' ? light : dark;
    for (const meta of COLOR_ROLE_META) {
      const hex = readDtcgColor(modeNode[meta.cssName]);
      if (hex) {
        target[meta.key] = hex;
        matched.push(`color.${mode}.${meta.cssName}`);
      }
    }
  }

  const dimNode = root.dimension as Record<string, unknown> | undefined;
  const radiusNode = dimNode?.radius as Record<string, unknown> | undefined;
  const nextRadius = { ...baseState.shape.radius };
  for (const key of ['sm', 'md', 'lg', 'full'] as const) {
    const px = readDtcgDimension(radiusNode?.[key]);
    if (px !== null) {
      nextRadius[key] = Math.round(px);
      matched.push(`radius.${key}`);
    }
  }

  const bwNode = dimNode?.borderWidth as Record<string, unknown> | undefined;
  const parsedBw = readDtcgDimension(bwNode?.default);
  const borderWidth = parsedBw ?? baseState.shape.borderWidth;
  if (parsedBw !== null) matched.push('borderWidth');

  if (matched.length === 0) {
    warnings.push('No recognized DTCG tokens found (expected color.light/dark and dimension.radius).');
  }

  return {
    source: 'dtcg',
    state: sanitizeState({
      ...baseState,
      activePresetId: null,
      palettes: { light, dark },
      shape: { ...baseState.shape, radius: nextRadius, borderWidth },
    }),
    matched,
    warnings,
  };
}
