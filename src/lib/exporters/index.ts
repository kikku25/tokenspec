import type { DesignSystemState, ExportFormatId } from '../../types/tokens';
import { generateCssVariables } from './css';
import { generateDesignMd } from './designMd';
import { generateTailwindV4Theme } from './tailwind';
import { generateShadcnTheme } from './shadcn';
import { generateDtcgJson } from './dtcg';
import { generateAgentSnippet } from './agents';

export interface ExportFormatSpec {
  id: ExportFormatId;
  label: string;
  shortLabel: string;
  filename: string;
  exactFilename: boolean;
  mimeType: string;
  language: 'css' | 'markdown' | 'json';
  generate: (state: DesignSystemState) => string;
}

export const EXPORT_FORMATS: readonly ExportFormatSpec[] = [
  {
    id: 'css',
    label: 'CSS Variables',
    shortLabel: 'CSS',
    filename: 'tokens.css',
    exactFilename: false,
    mimeType: 'text/css',
    language: 'css',
    generate: generateCssVariables,
  },
  {
    id: 'design-md',
    label: 'DESIGN.md',
    shortLabel: 'DESIGN.md',
    filename: 'DESIGN.md',
    exactFilename: true,
    mimeType: 'text/markdown',
    language: 'markdown',
    generate: generateDesignMd,
  },
  {
    id: 'tailwind',
    label: 'Tailwind v4',
    shortLabel: 'TW v4',
    filename: 'theme.css',
    exactFilename: false,
    mimeType: 'text/css',
    language: 'css',
    generate: generateTailwindV4Theme,
  },
  {
    id: 'shadcn',
    label: 'shadcn/ui',
    shortLabel: 'shadcn',
    filename: 'globals.css',
    exactFilename: true,
    mimeType: 'text/css',
    language: 'css',
    generate: generateShadcnTheme,
  },
  {
    id: 'dtcg',
    label: 'DTCG JSON',
    shortLabel: 'JSON',
    filename: 'tokens.json',
    exactFilename: false,
    mimeType: 'application/json',
    language: 'json',
    generate: generateDtcgJson,
  },
  {
    id: 'agents',
    label: 'AI Agent Pack',
    shortLabel: 'Agents',
    filename: 'AGENTS.md',
    exactFilename: true,
    mimeType: 'text/markdown',
    language: 'markdown',
    generate: (state) => generateAgentSnippet(state, 'agents-md'),
  },
] as const;

export function getExportFormat(id: ExportFormatId): ExportFormatSpec {
  return EXPORT_FORMATS.find((f) => f.id === id) ?? EXPORT_FORMATS[0]!;
}
