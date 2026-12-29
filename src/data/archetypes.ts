import type { DesignSystemState, ShapeConfig, TypographyConfig } from '../types/tokens';
import { PRESETS } from './presets';

export interface DesignArchetype {
  id: string;
  label: string;
  description: string;
  presetId: string;
  shape: ShapeConfig;
  typography: TypographyConfig;
}

export const ARCHETYPES: readonly DesignArchetype[] = [
  {
    id: 'saas',
    label: 'SaaS App',
    description: 'Clean hairline dashboard shell',
    presetId: 'nordic-slate',
    shape: {
      radius: { sm: 4, md: 8, lg: 12, full: 9999, linked: true },
      borderWidth: 1,
      borderStyle: 'hairline',
      elevation: 'subtle',
      spacingBase: 4,
      motion: 'snappy',
    },
    typography: {
      displayFont: 'plus-jakarta-sans',
      bodyFont: 'inter',
      monoFont: 'jetbrains-mono',
      baseSize: 14,
      scaleRatio: 1.2,
      headingWeight: 700,
      bodyWeight: 400,
      lineHeight: 1.5,
      headingTracking: -0.025,
      measureCh: 65,
    },
  },
  {
    id: 'editorial',
    label: 'Editorial',
    description: 'Warm serif prose & crisp rules',
    presetId: 'editorial-paper',
    shape: {
      radius: { sm: 2, md: 4, lg: 6, full: 9999, linked: true },
      borderWidth: 1,
      borderStyle: 'hairline',
      elevation: 'none',
      spacingBase: 6,
      motion: 'standard',
    },
    typography: {
      displayFont: 'newsreader',
      bodyFont: 'inter',
      monoFont: 'ibm-plex-mono',
      baseSize: 16,
      scaleRatio: 1.25,
      headingWeight: 600,
      bodyWeight: 400,
      lineHeight: 1.65,
      headingTracking: -0.02,
      measureCh: 64,
    },
  },
  {
    id: 'devtool',
    label: 'DevTool',
    description: 'Sharp geometry & dense mono',
    presetId: 'carbon-mint',
    shape: {
      radius: { sm: 0, md: 0, lg: 0, full: 0, linked: true },
      borderWidth: 1,
      borderStyle: 'hairline',
      elevation: 'none',
      spacingBase: 4,
      motion: 'snappy',
    },
    typography: {
      displayFont: 'space-grotesk',
      bodyFont: 'ibm-plex-sans',
      monoFont: 'jetbrains-mono',
      baseSize: 14,
      scaleRatio: 1.2,
      headingWeight: 600,
      bodyWeight: 400,
      lineHeight: 1.5,
      headingTracking: -0.03,
      measureCh: 70,
    },
  },
  {
    id: 'commerce',
    label: 'E-Commerce',
    description: 'Rounded tactile cards & warmth',
    presetId: 'terracotta-studio',
    shape: {
      radius: { sm: 6, md: 12, lg: 20, full: 9999, linked: true },
      borderWidth: 1,
      borderStyle: 'hairline',
      elevation: 'subtle',
      spacingBase: 6,
      motion: 'expressive',
    },
    typography: {
      displayFont: 'fraunces',
      bodyFont: 'dm-sans',
      monoFont: 'ibm-plex-mono',
      baseSize: 15,
      scaleRatio: 1.25,
      headingWeight: 600,
      bodyWeight: 400,
      lineHeight: 1.55,
      headingTracking: -0.02,
      measureCh: 62,
    },
  },
  {
    id: 'minimal',
    label: 'Minimal',
    description: 'Borderless monochrome rhythm',
    presetId: 'amber-mono',
    shape: {
      radius: { sm: 3, md: 6, lg: 10, full: 9999, linked: true },
      borderWidth: 1,
      borderStyle: 'borderless',
      elevation: 'none',
      spacingBase: 8,
      motion: 'standard',
    },
    typography: {
      displayFont: 'manrope',
      bodyFont: 'system-sans',
      monoFont: 'system-mono',
      baseSize: 15,
      scaleRatio: 1.25,
      headingWeight: 700,
      bodyWeight: 400,
      lineHeight: 1.6,
      headingTracking: -0.03,
      measureCh: 60,
    },
  },
];

export function applyArchetypeToState(state: DesignSystemState, archetypeId: string): DesignSystemState {
  const archetype = ARCHETYPES.find((a) => a.id === archetypeId);
  if (!archetype) return state;
  const preset = PRESETS.find((p) => p.id === archetype.presetId);
  if (!preset) return state;
  return {
    ...state,
    name: preset.name,
    activePresetId: preset.id,
    palettes: {
      light: { ...preset.palettes.light },
      dark: { ...preset.palettes.dark },
    },
    shape: {
      ...archetype.shape,
      radius: { ...archetype.shape.radius },
    },
    typography: { ...archetype.typography },
  };
}
