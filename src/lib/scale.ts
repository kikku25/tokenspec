import type { CSSProperties } from 'react';
import {
  COLOR_ROLE_META,
  type BorderStyle,
  type ColorRoles,
  type DesignSystemState,
  type ElevationMode,
  type RadiusConfig,
  type SpacingBase,
  type ThemeMode,
} from '../types/tokens';
import { getFontOption } from '../data/fonts';
import { hexToRgba, softBadgeAlpha } from './color';

export interface SpacingScale {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  '2xl': number;
}

export interface TypeRampStep {
  key: 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'mono';
  label: string;
  sizePx: number;
  sizeRem: string;
  weight: number;
  lineHeight: number;
  tracking: string;
  trackingPx: number;
  fontRole: 'display' | 'body' | 'mono';
}

export function computeLinkedRadii(md: number): Omit<RadiusConfig, 'linked'> {
  const clamped = Math.max(0, Math.min(32, Math.round(md)));
  if (clamped === 0) {
    return { sm: 0, md: 0, lg: 0, full: 0 };
  }
  return {
    sm: Math.max(2, Math.round(clamped * 0.5)),
    md: clamped,
    lg: Math.min(32, Math.round(clamped * 1.75)),
    full: 9999,
  };
}

export function computeSpacingScale(base: SpacingBase): SpacingScale {
  return {
    xs: base,
    sm: base * 2,
    md: base * 4,
    lg: base * 6,
    xl: base * 8,
    '2xl': base * 12,
  };
}

export function computeTypeRamp(state: DesignSystemState): TypeRampStep[] {
  const { baseSize, scaleRatio, headingWeight, bodyWeight, lineHeight, headingTracking } = state.typography;
  const r = scaleRatio;
  const toRem = (px: number) => `${(px / 16).toFixed(3).replace(/\.?0+$/, '')}rem`;
  const toPx = (sizePx: number, em: number) => Math.round(sizePx * em * 100) / 100;

  const h1Px = Math.round(baseSize * r * r * r * 10) / 10;
  const h2Px = Math.round(baseSize * r * r * 10) / 10;
  const h3Px = Math.round(baseSize * r * 10) / 10;
  const smallPx = Math.max(11, Math.round((baseSize / Math.max(1.12, r)) * 10) / 10);
  const monoPx = Math.max(11, Math.round(baseSize * 0.87 * 10) / 10);
  const h2Em = Number((headingTracking * 0.8).toFixed(3));
  const h3Em = Number((headingTracking * 0.5).toFixed(3));

  return [
    { key: 'h1', label: 'H1 Display', sizePx: h1Px, sizeRem: toRem(h1Px), weight: headingWeight, lineHeight: 1.12, tracking: `${headingTracking}em`, trackingPx: toPx(h1Px, headingTracking), fontRole: 'display' },
    { key: 'h2', label: 'H2 Section', sizePx: h2Px, sizeRem: toRem(h2Px), weight: headingWeight, lineHeight: 1.2, tracking: `${h2Em}em`, trackingPx: toPx(h2Px, h2Em), fontRole: 'display' },
    { key: 'h3', label: 'H3 Card', sizePx: h3Px, sizeRem: toRem(h3Px), weight: Math.max(400, headingWeight - 100), lineHeight: 1.28, tracking: `${h3Em}em`, trackingPx: toPx(h3Px, h3Em), fontRole: 'display' },
    { key: 'body', label: 'Body', sizePx: baseSize, sizeRem: toRem(baseSize), weight: bodyWeight, lineHeight, tracking: '0em', trackingPx: 0, fontRole: 'body' },
    { key: 'small', label: 'Small', sizePx: smallPx, sizeRem: toRem(smallPx), weight: bodyWeight, lineHeight: 1.45, tracking: '0.005em', trackingPx: toPx(smallPx, 0.005), fontRole: 'body' },
    { key: 'mono', label: 'Mono', sizePx: monoPx, sizeRem: toRem(monoPx), weight: 500, lineHeight: 1.5, tracking: '0em', trackingPx: 0, fontRole: 'mono' },
  ];
}

export function computeShadows(
  elevation: ElevationMode,
  borderStyle: BorderStyle,
  roles: ColorRoles,
  mode: ThemeMode,
): { sm: string; md: string } {
  if (elevation === 'hard-offset') {
    return {
      sm: `2px 2px 0px ${roles.border}`,
      md: `4px 4px 0px ${roles.text}`,
    };
  }
  if (elevation === 'none' && borderStyle === 'hard-offset') {
    return {
      sm: `3px 3px 0px ${roles.border}`,
      md: `4px 4px 0px ${roles.text}`,
    };
  }
  if (elevation === 'none') {
    return { sm: 'none', md: 'none' };
  }
  const alphaSm = mode === 'dark' ? 0.35 : 0.06;
  const alphaMd = mode === 'dark' ? 0.45 : 0.1;
  return {
    sm: `0 1px 2px ${hexToRgba('#000000', alphaSm)}`,
    md: `0 6px 20px -4px ${hexToRgba('#000000', alphaMd)}`,
  };
}

export function computeEffectiveBorderWidth(state: DesignSystemState): number {
  if (state.shape.borderStyle === 'borderless') return 0;
  return state.shape.borderWidth;
}

export function buildPreviewCssVars(state: DesignSystemState): CSSProperties {
  const roles = state.palettes[state.mode];
  const spacing = computeSpacingScale(state.shape.spacingBase);
  const ramp = computeTypeRamp(state);
  const shadows = computeShadows(state.shape.elevation, state.shape.borderStyle, roles, state.mode);
  const displayFont = getFontOption(state.typography.displayFont);
  const bodyFont = getFontOption(state.typography.bodyFont);
  const monoFont = getFontOption(state.typography.monoFont);
  const borderWidth = computeEffectiveBorderWidth(state);
  const stepMap = Object.fromEntries(ramp.map((s) => [s.key, s]));
  const accentAlpha = softBadgeAlpha(state.mode, true);
  const semanticAlpha = softBadgeAlpha(state.mode, false);

  const vars: Record<string, string> = {
    '--tok-font-display': displayFont.cssStack,
    '--tok-font-body': bodyFont.cssStack,
    '--tok-font-mono': monoFont.cssStack,
    '--tok-text-h1': `${stepMap.h1!.sizePx}px`,
    '--tok-text-h2': `${stepMap.h2!.sizePx}px`,
    '--tok-text-h3': `${stepMap.h3!.sizePx}px`,
    '--tok-text-body': `${stepMap.body!.sizePx}px`,
    '--tok-text-small': `${stepMap.small!.sizePx}px`,
    '--tok-text-mono': `${stepMap.mono!.sizePx}px`,
    '--tok-weight-heading': String(state.typography.headingWeight),
    '--tok-weight-h3': String(stepMap.h3!.weight),
    '--tok-weight-body': String(state.typography.bodyWeight),
    '--tok-leading-h1': String(stepMap.h1!.lineHeight),
    '--tok-leading-h3': String(stepMap.h3!.lineHeight),
    '--tok-leading-body': String(state.typography.lineHeight),
    '--tok-tracking-heading': `${state.typography.headingTracking}em`,
    '--tok-radius-sm': `${state.shape.radius.sm}px`,
    '--tok-radius-md': `${state.shape.radius.md}px`,
    '--tok-radius-lg': `${state.shape.radius.lg}px`,
    '--tok-radius-full': `${state.shape.radius.full}px`,
    '--tok-border-width': `${borderWidth}px`,
    '--tok-shadow-sm': shadows.sm,
    '--tok-shadow-md': shadows.md,
    '--tok-space-xs': `${spacing.xs}px`,
    '--tok-space-sm': `${spacing.sm}px`,
    '--tok-space-md': `${spacing.md}px`,
    '--tok-space-lg': `${spacing.lg}px`,
    '--tok-space-xl': `${spacing.xl}px`,
    '--tok-space-2xl': `${spacing['2xl']}px`,
    '--tok-primary-soft': hexToRgba(roles.primary, accentAlpha),
    '--tok-accent-soft': hexToRgba(roles.accent, accentAlpha),
    '--tok-success-soft': hexToRgba(roles.success, semanticAlpha),
    '--tok-warning-soft': hexToRgba(roles.warning, semanticAlpha),
    '--tok-danger-soft': hexToRgba(roles.danger, semanticAlpha),
    '--tok-focus-ring': roles.primary,
  };

  for (const meta of COLOR_ROLE_META) {
    vars[`--tok-color-${meta.cssName}`] = roles[meta.key];
  }

  return vars as CSSProperties;
}
