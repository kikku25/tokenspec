import type { FontId } from '../types/tokens';

export interface FontOption {
  id: FontId;
  label: string;
  category: 'sans' | 'serif' | 'mono';
  cssStack: string;
  googleQuery: string | null;
  weights: readonly number[];
}

export const FONT_OPTIONS: readonly FontOption[] = [
  {
    id: 'inter',
    label: 'Inter',
    category: 'sans',
    cssStack: '"Inter", ui-sans-serif, system-ui, -apple-system, sans-serif',
    googleQuery: 'Inter:wght@400;500;600;700;800',
    weights: [400, 500, 600, 700, 800],
  },
  {
    id: 'plus-jakarta-sans',
    label: 'Plus Jakarta Sans',
    category: 'sans',
    cssStack: '"Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, sans-serif',
    googleQuery: 'Plus+Jakarta+Sans:wght@400;500;600;700;800',
    weights: [400, 500, 600, 700, 800],
  },
  {
    id: 'dm-sans',
    label: 'DM Sans',
    category: 'sans',
    cssStack: '"DM Sans", ui-sans-serif, system-ui, -apple-system, sans-serif',
    googleQuery: 'DM+Sans:wght@400;500;600;700',
    weights: [400, 500, 600, 700],
  },
  {
    id: 'manrope',
    label: 'Manrope',
    category: 'sans',
    cssStack: '"Manrope", ui-sans-serif, system-ui, -apple-system, sans-serif',
    googleQuery: 'Manrope:wght@400;500;600;700;800',
    weights: [400, 500, 600, 700, 800],
  },
  {
    id: 'space-grotesk',
    label: 'Space Grotesk',
    category: 'sans',
    cssStack: '"Space Grotesk", ui-sans-serif, system-ui, -apple-system, sans-serif',
    googleQuery: 'Space+Grotesk:wght@400;500;600;700',
    weights: [400, 500, 600, 700],
  },
  {
    id: 'ibm-plex-sans',
    label: 'IBM Plex Sans',
    category: 'sans',
    cssStack: '"IBM Plex Sans", ui-sans-serif, system-ui, -apple-system, sans-serif',
    googleQuery: 'IBM+Plex+Sans:wght@400;500;600;700',
    weights: [400, 500, 600, 700],
  },
  {
    id: 'instrument-serif',
    label: 'Instrument Serif',
    category: 'serif',
    cssStack: '"Instrument Serif", ui-serif, Georgia, Cambria, serif',
    googleQuery: 'Instrument+Serif:wght@400',
    weights: [400],
  },
  {
    id: 'fraunces',
    label: 'Fraunces',
    category: 'serif',
    cssStack: '"Fraunces", ui-serif, Georgia, Cambria, serif',
    googleQuery: 'Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700',
    weights: [400, 500, 600, 700],
  },
  {
    id: 'newsreader',
    label: 'Newsreader',
    category: 'serif',
    cssStack: '"Newsreader", ui-serif, Georgia, Cambria, serif',
    googleQuery: 'Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600;6..72,700',
    weights: [400, 500, 600, 700],
  },
  {
    id: 'ibm-plex-mono',
    label: 'IBM Plex Mono',
    category: 'mono',
    cssStack: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    googleQuery: 'IBM+Plex+Mono:wght@400;500;600;700',
    weights: [400, 500, 600, 700],
  },
  {
    id: 'jetbrains-mono',
    label: 'JetBrains Mono',
    category: 'mono',
    cssStack: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    googleQuery: 'JetBrains+Mono:wght@400;500;600;700',
    weights: [400, 500, 600, 700],
  },
  {
    id: 'system-sans',
    label: 'System Sans',
    category: 'sans',
    cssStack: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    googleQuery: null,
    weights: [400, 500, 600, 700, 800],
  },
  {
    id: 'system-serif',
    label: 'System Serif',
    category: 'serif',
    cssStack: 'ui-serif, Georgia, Cambria, "Times New Roman", serif',
    googleQuery: null,
    weights: [400, 500, 600, 700, 800],
  },
  {
    id: 'system-mono',
    label: 'System Mono',
    category: 'mono',
    cssStack: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    googleQuery: null,
    weights: [400, 500, 600, 700],
  },
] as const;

const FONT_MAP: ReadonlyMap<FontId, FontOption> = new Map(FONT_OPTIONS.map((f) => [f.id, f]));

export const ALLOWED_FONT_IDS: readonly FontId[] = FONT_OPTIONS.map((f) => f.id);

export function getFontOption(id: FontId): FontOption {
  return FONT_MAP.get(id) ?? FONT_OPTIONS[0]!;
}

export function isAllowedFontId(value: unknown): value is FontId {
  return typeof value === 'string' && FONT_MAP.has(value as FontId);
}

export function buildGoogleFontsUrl(ids: readonly FontId[]): string | null {
  const uniqueQueries = new Set<string>();
  for (const id of ids) {
    const option = FONT_MAP.get(id);
    if (option?.googleQuery) {
      uniqueQueries.add(option.googleQuery);
    }
  }
  if (uniqueQueries.size === 0) return null;
  const families = [...uniqueQueries].sort().map((q) => `family=${q}`).join('&');
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}
