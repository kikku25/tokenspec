import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ColorRoleKey,
  DesignSystemState,
  ExportFormatId,
  ExportOptions,
  RadiusConfig,
  SceneId,
  ShapeConfig,
  ThemeMode,
  TypographyConfig,
} from '../types/tokens';
import { createDefaultState, PRESETS } from '../data/presets';
import { applyArchetypeToState } from '../data/archetypes';
import {
  autoFixAgainstSoftBg,
  autoFixContrast,
  deriveOppositeAccent,
  fixAllPaletteContrast,
  fixContrastPairInPalette,
  generateRandomFlatPalette,
  normalizeHex,
  pickReadableTextOn,
  softBadgeAlpha,
} from '../lib/color';
import { computeLinkedRadii } from '../lib/scale';
import { sanitizeCssPrefix, sanitizeSystemNameDraft } from '../lib/sanitize';
import { decodeStateFromHash, loadStoredState, parseDeepLinkParams, saveStoredState } from '../lib/storage';
import {
  commitHistory,
  createHistory,
  redoHistory,
  undoHistory,
  type HistoryState,
} from '../lib/history';

function clearUrlHash(): void {
  try {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  } catch {
    // Ignore history restrictions in sandboxed iframes.
  }
}

export interface InitialHydration {
  state: DesignSystemState;
  scene: SceneId;
  exportFormat: ExportFormatId;
}

function loadInitialHydration(): InitialHydration {
  const defaults: InitialHydration = { state: createDefaultState(), scene: 'dashboard', exportFormat: 'css' };
  if (typeof window === 'undefined') return defaults;

  const deep = parseDeepLinkParams(window.location.search);
  const scene = deep.scene ?? 'dashboard';
  const exportFormat = deep.exportFormat ?? 'css';

  if (window.location.hash.startsWith('#s=')) {
    const fromHash = decodeStateFromHash(window.location.hash);
    clearUrlHash();
    if (fromHash) {
      return { state: deep.mode ? { ...fromHash, mode: deep.mode } : fromHash, scene, exportFormat };
    }
  }

  if (deep.presetId) {
    const preset = PRESETS.find((p) => p.id === deep.presetId);
    if (preset) {
      const base = createDefaultState();
      return {
        state: {
          ...base,
          name: preset.name,
          mode: deep.mode ?? base.mode,
          activePresetId: preset.id,
          palettes: { light: { ...preset.palettes.light }, dark: { ...preset.palettes.dark } },
        },
        scene,
        exportFormat,
      };
    }
  }

  const fromStorage = loadStoredState();
  if (fromStorage) {
    return { state: deep.mode ? { ...fromStorage, mode: deep.mode } : fromStorage, scene, exportFormat };
  }

  return { state: deep.mode ? { ...defaults.state, mode: deep.mode } : defaults.state, scene, exportFormat };
}

function shallowEqual<T extends object>(a: T, b: T): boolean {
  const keys = Object.keys(b) as Array<keyof T>;
  return keys.every((k) => Object.is(a[k], b[k]));
}

export function useTokenState() {
  const [initial] = useState<InitialHydration>(loadInitialHydration);
  const [history, setHistory] = useState<HistoryState<DesignSystemState>>(() =>
    createHistory(initial.state),
  );
  const [lockedRoles, setLockedRoles] = useState<Partial<Record<ThemeMode, Partial<Record<ColorRoleKey, boolean>>>>>({});

  const state = history.present;
  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveStoredState(state);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    const flush = () => saveStoredState(latestStateRef.current);
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-studio-theme', state.mode);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', state.mode === 'dark' ? '#0f1012' : '#f3f3f1');
    }
  }, [state.mode]);

  const update = useCallback(
    (updater: (prev: DesignSystemState) => DesignSystemState, coalesceKey?: string) => {
      setHistory((curr) => commitHistory(curr, updater(curr.present), { coalesceKey }));
    },
    [],
  );

  const undo = useCallback(() => setHistory((curr) => undoHistory(curr)), []);
  const redo = useCallback(() => setHistory((curr) => redoHistory(curr)), []);

  const replaceState = useCallback((next: DesignSystemState) => {
    update(() => next);
  }, [update]);

  const setName = useCallback(
    (raw: string) => {
      const nextName = sanitizeSystemNameDraft(raw);
      update((prev) => (prev.name === nextName ? prev : { ...prev, name: nextName }), 'name');
    },
    [update],
  );

  const setMode = useCallback((mode: ThemeMode) => {
    update((prev) => (prev.mode === mode ? prev : { ...prev, mode }));
  }, [update]);

  const toggleMode = useCallback(() => {
    update((prev) => ({ ...prev, mode: prev.mode === 'light' ? 'dark' : 'light' }));
  }, [update]);

  const applyPreset = useCallback((presetId: string) => {
    const preset = PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    update((prev) => {
      const lightSame = shallowEqual(prev.palettes.light, preset.palettes.light);
      const darkSame = shallowEqual(prev.palettes.dark, preset.palettes.dark);
      if (prev.activePresetId === preset.id && lightSame && darkSame) return prev;
      const shouldRename =
        prev.activePresetId !== null ||
        prev.name.trim() === '' ||
        PRESETS.some((p) => p.name === prev.name);
      return {
        ...prev,
        activePresetId: preset.id,
        name: shouldRename ? preset.name : prev.name,
        palettes: { light: { ...preset.palettes.light }, dark: { ...preset.palettes.dark } },
      };
    });
  }, [update]);

  const applyArchetype = useCallback((archetypeId: string) => {
    update((prev) => applyArchetypeToState(prev, archetypeId));
  }, [update]);

  const toggleLockRole = useCallback((role: ColorRoleKey) => {
    const mode = latestStateRef.current.mode;
    setLockedRoles((prev) => {
      const currentModeLocks = prev[mode] ?? {};
      return {
        ...prev,
        [mode]: {
          ...currentModeLocks,
          [role]: !currentModeLocks[role],
        },
      };
    });
  }, []);

  const setColor = useCallback(
    (role: ColorRoleKey, rawHex: string, targetMode?: ThemeMode, coalesce = false) => {
      const normalized = normalizeHex(rawHex);
      if (!normalized) return;
      update(
        (prev) => {
          const modeKey = targetMode ?? prev.mode;
          if (prev.palettes[modeKey][role] === normalized) return prev;
          return {
            ...prev,
            activePresetId: null,
            palettes: {
              ...prev.palettes,
              [modeKey]: { ...prev.palettes[modeKey], [role]: normalized },
            },
          };
        },
        coalesce ? `color:${targetMode ?? 'active'}:${role}` : undefined,
      );
    },
    [update],
  );

  const fixContrastPair = useCallback((fgKey: ColorRoleKey, bgKey: ColorRoleKey, minRatio: number) => {
    update((prev) => {
      const currentRoles = prev.palettes[prev.mode];
      const nextRoles = fixContrastPairInPalette(currentRoles, fgKey, bgKey, minRatio, prev.mode);
      if (shallowEqual(currentRoles, nextRoles)) return prev;
      return {
        ...prev,
        activePresetId: null,
        palettes: { ...prev.palettes, [prev.mode]: nextRoles },
      };
    });
  }, [update]);

  const fixAllContrast = useCallback(() => {
    update((prev) => {
      const currentRoles = prev.palettes[prev.mode];
      const fixedRoles = fixAllPaletteContrast(currentRoles, prev.mode);
      if (shallowEqual(currentRoles, fixedRoles)) return prev;
      return {
        ...prev,
        activePresetId: null,
        palettes: { ...prev.palettes, [prev.mode]: fixedRoles },
      };
    });
  }, [update]);

  const syncAccentsToOtherMode = useCallback(() => {
    update((prev) => {
      const fromMode = prev.mode;
      const toMode: ThemeMode = fromMode === 'light' ? 'dark' : 'light';
      const src = prev.palettes[fromMode];
      const dst = prev.palettes[toMode];
      const nextPrimary = autoFixContrast(deriveOppositeAccent(src.primary, toMode), dst.surface, 3.0);
      const nextPrimaryText = autoFixContrast(pickReadableTextOn(nextPrimary), nextPrimary, 4.5);
      const nextAccent = autoFixAgainstSoftBg(
        deriveOppositeAccent(src.accent, toMode),
        dst.surface,
        softBadgeAlpha(toMode, true),
        4.5,
      );
      const nextDst = { ...dst, primary: nextPrimary, primaryText: nextPrimaryText, accent: nextAccent };
      if (shallowEqual(dst, nextDst)) return prev;
      return {
        ...prev,
        activePresetId: null,
        palettes: { ...prev.palettes, [toMode]: nextDst },
      };
    });
  }, [update]);

  const randomizePalette = useCallback(() => {
    update((prev) => ({
      ...prev,
      activePresetId: null,
      palettes: generateRandomFlatPalette(Math.random, prev.palettes, lockedRoles),
    }));
  }, [update, lockedRoles]);

  const setRadius = useCallback((partial: Partial<RadiusConfig>, coalesceKey?: string) => {
    update((prev) => {
      const current = prev.shape.radius;
      const targetMd = typeof partial.md === 'number' ? partial.md : current.md;
      let nextRadius: RadiusConfig;

      if (partial.linked === true || (typeof partial.md === 'number' && (partial.linked ?? current.linked))) {
        const linked = computeLinkedRadii(targetMd);
        nextRadius = {
          ...linked,
          full: typeof partial.full === 'number' ? partial.full : current.full,
          linked: true,
        };
      } else {
        nextRadius = { ...current, ...partial };
      }

      if (shallowEqual(current, nextRadius)) return prev;
      return { ...prev, shape: { ...prev.shape, radius: nextRadius } };
    }, coalesceKey);
  }, [update]);

  const setShape = useCallback((partial: Partial<Omit<ShapeConfig, 'radius'>>, coalesceKey?: string) => {
    update((prev) => {
      const nextShape = { ...prev.shape, ...partial };
      if (shallowEqual(prev.shape, nextShape)) return prev;
      return { ...prev, shape: nextShape };
    }, coalesceKey);
  }, [update]);

  const setTypography = useCallback((partial: Partial<TypographyConfig>, coalesceKey?: string) => {
    update((prev) => {
      const nextTypo = { ...prev.typography, ...partial };
      if (shallowEqual(prev.typography, nextTypo)) return prev;
      return { ...prev, typography: nextTypo };
    }, coalesceKey);
  }, [update]);

  const setExportOptions = useCallback((partial: Partial<ExportOptions>, coalesceKey?: string) => {
    update((prev) => {
      const nextOpts: ExportOptions = {
        ...prev.exportOptions,
        ...partial,
        ...(typeof partial.cssPrefix === 'string' ? { cssPrefix: sanitizeCssPrefix(partial.cssPrefix) } : {}),
      };
      if (shallowEqual(prev.exportOptions, nextOpts)) return prev;
      return { ...prev, exportOptions: nextOpts };
    }, coalesceKey);
  }, [update]);

  const reset = useCallback(() => {
    update((prev) => ({ ...createDefaultState(), mode: prev.mode }));
  }, [update]);

  return {
    state,
    initialScene: initial.scene,
    initialExportFormat: initial.exportFormat,
    lockedRoles: lockedRoles[state.mode] ?? {},
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    undo,
    redo,
    replaceState,
    setName,
    setMode,
    toggleMode,
    applyPreset,
    applyArchetype,
    toggleLockRole,
    setColor,
    fixContrastPair,
    fixAllContrast,
    syncAccentsToOtherMode,
    randomizePalette,
    setRadius,
    setShape,
    setTypography,
    setExportOptions,
    reset,
  };
}
