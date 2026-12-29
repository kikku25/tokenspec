import type { DesignSystemState } from '../../types/tokens';
import { generatePaletteFromSeed, normalizeHex } from '../color';
import { sanitizeState } from '../sanitize';
import { importFromCss } from './css';
import { importFromDesignMd } from './designMd';
import { importFromDtcg } from './dtcg';
import { MAX_IMPORT_TEXT_BYTES, type ImportResult } from './types';

function tryImportTailwindScale(text: string, baseState: DesignSystemState): ImportResult | null {
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const stop500 = parsed['500'] ?? parsed['600'] ?? parsed['400'];
    if (typeof stop500 !== 'string') return null;
    const primary = normalizeHex(stop500);
    if (!primary) return null;
    const palettes = generatePaletteFromSeed(primary);
    return {
      source: 'tailwind-scale',
      state: sanitizeState({ ...baseState, activePresetId: null, palettes }),
      matched: ['500->seed'],
      warnings: [],
    };
  } catch {
    return null;
  }
}

export function autoImportTokens(rawText: string, baseState: DesignSystemState): ImportResult {
  if (rawText.length > MAX_IMPORT_TEXT_BYTES) {
    return {
      source: 'css',
      state: baseState,
      matched: [],
      warnings: [`Input exceeds ${Math.round(MAX_IMPORT_TEXT_BYTES / 1000)} KB safety limit.`],
    };
  }

  const trimmed = rawText.trim();
  if (!trimmed) {
    return { source: 'css', state: baseState, matched: [], warnings: ['Paste CSS, DESIGN.md, Tailwind v4, or DTCG JSON first.'] };
  }

  if (/^---\r?\n/.test(trimmed)) {
    return importFromDesignMd(trimmed, baseState);
  }
  if (trimmed.startsWith('{')) {
    if (!trimmed.includes('"$type"') && !trimmed.includes('"color"')) {
      const scaleTry = tryImportTailwindScale(trimmed, baseState);
      if (scaleTry) return scaleTry;
    }
    return importFromDtcg(trimmed, baseState);
  }
  return importFromCss(trimmed, baseState);
}
