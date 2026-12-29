import {
  ALLOWED_EXPORT_FORMATS,
  ALLOWED_SCENES,
  type DesignSystemState,
  type ExportFormatId,
  type SavedSystemEntry,
  type SceneId,
  type ThemeMode,
} from '../types/tokens';
import { PRESETS } from '../data/presets';
import { sanitizeState } from './sanitize';

const STORAGE_KEY = 'tokenspec:v1';
const LIBRARY_KEY = 'tokenspec:library:v1';
const LAYOUT_KEY = 'tokenspec:layout:v1';
const HASH_PREFIX = '#s=';
const MAX_HASH_LENGTH = 16_384;
const MAX_LIBRARY_ENTRIES = 25;
const MAX_LIBRARY_BYTES = 128_000;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9\-_]+$/.test(input)) return null;
  const padded = input.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - (input.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export function encodeStateToHash(state: DesignSystemState): string {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  return `${HASH_PREFIX}${bytesToBase64Url(bytes)}`;
}

export function decodeStateFromHash(hash: string): DesignSystemState | null {
  if (!hash || !hash.startsWith(HASH_PREFIX)) return null;
  if (hash.length > MAX_HASH_LENGTH) return null;
  const payload = hash.slice(HASH_PREFIX.length);
  if (!payload) return null;
  const bytes = base64UrlToBytes(payload);
  if (!bytes) return null;
  try {
    const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
    return sanitizeState(parsed);
  } catch {
    return null;
  }
}

export interface DeepLinkParams {
  presetId: string | null;
  mode: ThemeMode | null;
  scene: SceneId | null;
  exportFormat: ExportFormatId | null;
}

export function parseDeepLinkParams(search: string): DeepLinkParams {
  const params = new URLSearchParams(search);
  const presetRaw = params.get('preset');
  const modeRaw = params.get('mode');
  const sceneRaw = params.get('scene');
  const exportRaw = params.get('export');

  return {
    presetId: presetRaw && PRESETS.some((p) => p.id === presetRaw) ? presetRaw : null,
    mode: modeRaw === 'light' || modeRaw === 'dark' ? modeRaw : null,
    scene: sceneRaw && ALLOWED_SCENES.includes(sceneRaw as SceneId) ? (sceneRaw as SceneId) : null,
    exportFormat: exportRaw && ALLOWED_EXPORT_FORMATS.includes(exportRaw as ExportFormatId) ? (exportRaw as ExportFormatId) : null,
  };
}

export function loadStoredState(): DesignSystemState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > MAX_HASH_LENGTH) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
    return sanitizeState(parsed);
  } catch {
    return null;
  }
}

export function saveStoredState(state: DesignSystemState): boolean {
  try {
    const serialized = JSON.stringify(state);
    if (serialized.length > MAX_HASH_LENGTH) return false;
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

/* Saved Projects Library (no-account localStorage) */

export function loadLibrary(): SavedSystemEntry[] {
  try {
    const raw = window.localStorage.getItem(LIBRARY_KEY);
    if (!raw || raw.length > MAX_LIBRARY_BYTES) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: SavedSystemEntry[] = [];
    for (const item of parsed.slice(0, MAX_LIBRARY_ENTRIES)) {
      if (typeof item !== 'object' || item === null || Array.isArray(item)) continue;
      const rec = item as Record<string, unknown>;
      if (typeof rec.id !== 'string' || !rec.id.trim()) continue;
      const state = sanitizeState(rec.state);
      out.push({
        id: rec.id.slice(0, 64),
        savedAt: typeof rec.savedAt === 'string' ? rec.savedAt.slice(0, 40) : new Date().toISOString(),
        state,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function saveLibrary(entries: readonly SavedSystemEntry[]): boolean {
  try {
    const trimmed = entries.slice(0, MAX_LIBRARY_ENTRIES);
    const serialized = JSON.stringify(trimmed);
    if (serialized.length > MAX_LIBRARY_BYTES) return false;
    window.localStorage.setItem(LIBRARY_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function exportLibraryPack(entries: readonly SavedSystemEntry[]): string {
  return `${JSON.stringify({ schema: 'tokenspec.pack.v1', exportedAt: new Date().toISOString(), systems: entries.map((e) => e.state) }, null, 2)}\n`;
}

export function importLibraryPack(rawText: string): { states: DesignSystemState[]; error: string | null } {
  if (rawText.length > MAX_LIBRARY_BYTES) {
    return { states: [], error: 'Pack file exceeds 128 KB limit.' };
  }
  try {
    const parsed: unknown = JSON.parse(rawText);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { states: [], error: 'Expected a JSON pack object.' };
    }
    const rec = parsed as Record<string, unknown>;
    const list = Array.isArray(rec.systems) ? rec.systems : [rec];
    const states = list
      .filter((x) => typeof x === 'object' && x !== null && !Array.isArray(x))
      .slice(0, MAX_LIBRARY_ENTRIES)
      .map((x) => sanitizeState(x));
    if (states.length === 0) {
      return { states: [], error: 'No valid design systems found in JSON.' };
    }
    return { states, error: null };
  } catch {
    return { states: [], error: 'Invalid JSON syntax.' };
  }
}

export interface LayoutPrefs {
  inspectorWidth: number;
  exportWidth: number;
}

export function loadLayoutPrefs(): LayoutPrefs {
  const defaults = { inspectorWidth: 312, exportWidth: 420 };
  try {
    const raw = window.localStorage.getItem(LAYOUT_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<LayoutPrefs>;
    return {
      inspectorWidth: typeof parsed.inspectorWidth === 'number' && Number.isFinite(parsed.inspectorWidth)
        ? Math.max(260, Math.min(440, Math.round(parsed.inspectorWidth)))
        : defaults.inspectorWidth,
      exportWidth: typeof parsed.exportWidth === 'number' && Number.isFinite(parsed.exportWidth)
        ? Math.max(320, Math.min(600, Math.round(parsed.exportWidth)))
        : defaults.exportWidth,
    };
  } catch {
    return defaults;
  }
}

export function saveLayoutPrefs(prefs: LayoutPrefs): void {
  try {
    window.localStorage.setItem(LAYOUT_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors.
  }
}
