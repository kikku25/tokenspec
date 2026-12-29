import type { DesignSystemState } from '../../types/tokens';

export const MAX_IMPORT_TEXT_BYTES = 128_000;
export const MAX_IMPORT_IMAGE_BYTES = 10_000_000;

export type ImportSourceKind = 'css' | 'dtcg' | 'design-md' | 'tailwind-scale';

export interface ImportResult {
  source: ImportSourceKind;
  state: DesignSystemState;
  matched: string[];
  warnings: string[];
}
