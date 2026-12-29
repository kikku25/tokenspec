export type ThemeMode = 'light' | 'dark';

export type ColorRoleKey =
  | 'bg'
  | 'surface'
  | 'surfaceAlt'
  | 'border'
  | 'text'
  | 'textMuted'
  | 'primary'
  | 'primaryText'
  | 'accent'
  | 'danger'
  | 'success'
  | 'warning';

export type ColorRoles = Record<ColorRoleKey, string>;

export const COLOR_ROLE_KEYS: readonly ColorRoleKey[] = [
  'bg',
  'surface',
  'surfaceAlt',
  'border',
  'text',
  'textMuted',
  'primary',
  'primaryText',
  'accent',
  'danger',
  'success',
  'warning',
] as const;

export interface ColorRoleMeta {
  key: ColorRoleKey;
  label: string;
  cssName: string;
  description: string;
  group: 'Surface & Ink' | 'Brand & Accent' | 'Semantic';
}

export const COLOR_ROLE_META: readonly ColorRoleMeta[] = [
  { key: 'bg', label: 'Canvas Background', cssName: 'bg', description: 'Page backdrop behind cards and layouts', group: 'Surface & Ink' },
  { key: 'surface', label: 'Surface', cssName: 'surface', description: 'Primary card, modal, and panel fill', group: 'Surface & Ink' },
  { key: 'surfaceAlt', label: 'Surface Alt', cssName: 'surface-alt', description: 'Nested containers, inputs, and subtle fills', group: 'Surface & Ink' },
  { key: 'border', label: 'Border', cssName: 'border', description: 'Hairline dividers and structural outlines', group: 'Surface & Ink' },
  { key: 'text', label: 'Primary Text', cssName: 'text', description: 'Headings and body copy', group: 'Surface & Ink' },
  { key: 'textMuted', label: 'Muted Text', cssName: 'text-muted', description: 'Captions, timestamps, and secondary labels', group: 'Surface & Ink' },
  { key: 'primary', label: 'Primary Action', cssName: 'primary', description: 'Core CTAs, active tabs, and focus rings', group: 'Brand & Accent' },
  { key: 'primaryText', label: 'On Primary', cssName: 'primary-text', description: 'Text and icons rendered atop primary fills', group: 'Brand & Accent' },
  { key: 'accent', label: 'Accent', cssName: 'accent', description: 'Secondary highlights, pills, and charts', group: 'Brand & Accent' },
  { key: 'success', label: 'Success', cssName: 'success', description: 'Positive metrics, checks, and live status', group: 'Semantic' },
  { key: 'warning', label: 'Warning', cssName: 'warning', description: 'Caution badges and non-blocking alerts', group: 'Semantic' },
  { key: 'danger', label: 'Danger', cssName: 'danger', description: 'Errors, destructive actions, and alerts', group: 'Semantic' },
] as const;

export interface RadiusConfig {
  sm: number;
  md: number;
  lg: number;
  full: number;
  linked: boolean;
}

export type BorderStyle = 'hairline' | 'hard-offset' | 'borderless';
export type ElevationMode = 'none' | 'hard-offset' | 'subtle';
export type SpacingBase = 4 | 6 | 8;
export type MotionPreset = 'snappy' | 'standard' | 'expressive';

export interface ShapeConfig {
  radius: RadiusConfig;
  borderWidth: number;
  borderStyle: BorderStyle;
  elevation: ElevationMode;
  spacingBase: SpacingBase;
  motion?: MotionPreset;
}

export type FontId =
  | 'inter'
  | 'plus-jakarta-sans'
  | 'dm-sans'
  | 'manrope'
  | 'space-grotesk'
  | 'ibm-plex-sans'
  | 'instrument-serif'
  | 'fraunces'
  | 'newsreader'
  | 'ibm-plex-mono'
  | 'jetbrains-mono'
  | 'system-sans'
  | 'system-serif'
  | 'system-mono';

export type TypeScaleRatio = 1.125 | 1.2 | 1.25 | 1.333 | 1.414 | 1.5;

export interface TypographyConfig {
  displayFont: FontId;
  bodyFont: FontId;
  monoFont: FontId;
  baseSize: number;
  scaleRatio: number;
  headingWeight: number;
  bodyWeight: number;
  lineHeight: number;
  headingTracking: number;
  measureCh?: number;
}

export type TokenTarget = 'css' | 'tailwind' | 'shadcn';
export type ColorOutputFormat = 'hex' | 'oklch';

export interface ExportOptions {
  cssPrefix: string;
  includeColorSchemeMedia: boolean;
  includeUtilityHelpers: boolean;
  includeComments: boolean;
  includeAgentInstructions: boolean;
  embedCssTokens: boolean;
  tokenTarget: TokenTarget;
  colorFormat: ColorOutputFormat;
}

export interface DesignSystemState {
  name: string;
  mode: ThemeMode;
  activePresetId: string | null;
  palettes: Record<ThemeMode, ColorRoles>;
  shape: ShapeConfig;
  typography: TypographyConfig;
  exportOptions: ExportOptions;
}

export type ExportFormatId = 'css' | 'design-md' | 'tailwind' | 'shadcn' | 'dtcg' | 'agents';
export type SceneId = 'dashboard' | 'foundations' | 'states' | 'editorial' | 'scales';
export type VisionMode = 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';

export interface SavedSystemEntry {
  id: string;
  savedAt: string;
  state: DesignSystemState;
}

export const BOUNDS = {
  nameMaxLen: 60,
  prefixMaxLen: 20,
  slugMaxLen: 48,
  radiusMin: 0,
  radiusMax: 32,
  radiusFullMin: 0,
  radiusFullMax: 9999,
  borderWidthMin: 0,
  borderWidthMax: 3,
  baseSizeMin: 13,
  baseSizeMax: 18,
  scaleRatioMin: 1.08,
  scaleRatioMax: 1.5,
  headingWeightMin: 400,
  headingWeightMax: 800,
  bodyWeightMin: 400,
  bodyWeightMax: 500,
  lineHeightMin: 1.3,
  lineHeightMax: 1.85,
  trackingMin: -0.05,
  trackingMax: 0.04,
  measureMin: 48,
  measureMax: 82,
} as const;

export const ALLOWED_BORDER_STYLES: readonly BorderStyle[] = ['hairline', 'hard-offset', 'borderless'];
export const ALLOWED_ELEVATION_MODES: readonly ElevationMode[] = ['none', 'hard-offset', 'subtle'];
export const ALLOWED_SPACING_BASES: readonly SpacingBase[] = [4, 6, 8];
export const ALLOWED_SCALE_RATIOS: readonly TypeScaleRatio[] = [1.125, 1.2, 1.25, 1.333, 1.414, 1.5];
export const ALLOWED_MOTION_PRESETS: readonly MotionPreset[] = ['snappy', 'standard', 'expressive'];
export const ALLOWED_TOKEN_TARGETS: readonly TokenTarget[] = ['css', 'tailwind', 'shadcn'];
export const ALLOWED_COLOR_FORMATS: readonly ColorOutputFormat[] = ['hex', 'oklch'];
export const ALLOWED_SCENES: readonly SceneId[] = ['dashboard', 'foundations', 'states', 'editorial', 'scales'];
export const ALLOWED_EXPORT_FORMATS: readonly ExportFormatId[] = ['css', 'design-md', 'tailwind', 'shadcn', 'dtcg', 'agents'];
