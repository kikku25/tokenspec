import { describe, expect, it } from 'vitest';
import { PRESETS } from '../../data/presets';
import {
  auditPalette,
  autoFixContrast,
  fixAllPaletteContrast,
  fixContrastPairInPalette,
  formatRatio,
  generateRandomFlatPalette,
  getContrastRatio,
  normalizeHex,
} from '../color';

describe('color utilities', () => {
  it('normalizes 3-digit and 6-digit hex strings and rejects invalid input', () => {
    expect(normalizeHex('#FFF')).toBe('#ffffff');
    expect(normalizeHex('09c')).toBe('#0099cc');
    expect(normalizeHex('  #Ab12Cd  ')).toBe('#ab12cd');
    expect(normalizeHex('#12345')).toBeNull();
    expect(normalizeHex('red')).toBeNull();
    expect(normalizeHex('#zzzzzz')).toBeNull();
    expect(normalizeHex('')).toBeNull();
  });

  it('computes known WCAG contrast ratios and floors display labels', () => {
    expect(getContrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(getContrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
    expect(getContrastRatio('#123456', '#123456')).toBeCloseTo(1, 2);
    // Must not round 4.47 up to a misleading "4.5:1".
    expect(formatRatio(4.47)).toBe('4.4:1');
    expect(formatRatio(4.5)).toBe('4.5:1');
  });

  it('verifies every curated preset passes all WCAG contrast & soft-pill checks in light and dark modes', () => {
    for (const preset of PRESETS) {
      for (const mode of ['light', 'dark'] as const) {
        const audit = auditPalette(preset.palettes[mode], mode);
        for (const item of audit) {
          expect(
            item.result.ratio,
            `${preset.id} (${mode}) failed ${item.label}: ${item.result.ratio.toFixed(2)} < ${item.minRatio}`,
          ).toBeGreaterThanOrEqual(item.minRatio);
        }
      }
    }
  });

  it('autoFixContrast raises failing foreground color to target ratio', () => {
    const fixedOnLight = autoFixContrast('#b5b5b5', '#ffffff', 4.5);
    expect(getContrastRatio(fixedOnLight, '#ffffff')).toBeGreaterThanOrEqual(4.5);

    const fixedOnDark = autoFixContrast('#404040', '#121212', 4.5);
    expect(getContrastRatio(fixedOnDark, '#121212')).toBeGreaterThanOrEqual(4.5);
  });

  it('fixContrastPairInPalette keeps primaryText readable when adjusting primary', () => {
    const roles = {
      ...PRESETS[0]!.palettes.light,
      surface: '#ffffff',
      primary: '#b8b8b8',
      primaryText: '#3d3d3d',
    };
    const fixed = fixContrastPairInPalette(roles, 'primary', 'surface', 3.0, 'light');
    expect(getContrastRatio(fixed.primary, fixed.surface)).toBeGreaterThanOrEqual(3.0);
    expect(getContrastRatio(fixed.primaryText, fixed.primary)).toBeGreaterThanOrEqual(4.5);
  });

  it('fixAllPaletteContrast repairs broken and soft-pill failing palettes', () => {
    const broken = {
      ...PRESETS[0]!.palettes.light,
      text: '#cccccc',
      textMuted: '#e5e5e5',
      primary: '#e0e0e0',
      primaryText: '#ffffff',
      accent: '#d0d0d0',
      success: '#c5e8cf',
      danger: '#f8d0d0',
    };
    const repaired = fixAllPaletteContrast(broken, 'light');
    for (const item of auditPalette(repaired, 'light')) {
      expect(item.result.ratio, `${item.label}`).toBeGreaterThanOrEqual(item.minRatio);
    }
  });

  it('fixAllPaletteContrast handles opposite-polarity bg and surface safely', () => {
    const mixed = {
      ...PRESETS[0]!.palettes.light,
      bg: '#f5f3ef',
      surface: '#1f1d1a',
      text: '#ffffff',
    };
    const repaired = fixAllPaletteContrast(mixed, 'light');
    expect(getContrastRatio(repaired.text, repaired.bg)).toBeGreaterThanOrEqual(
      Math.min(getContrastRatio('#757575', mixed.bg), getContrastRatio('#757575', mixed.surface)) - 0.5,
    );
  });

  it('generateRandomFlatPalette produces AA+ palettes deterministically', () => {
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 10; i++) {
      const palettes = generateRandomFlatPalette(rng);
      for (const mode of ['light', 'dark'] as const) {
        const audit = auditPalette(palettes[mode], mode);
        for (const item of audit) {
          expect(item.result.ratio, `${mode} ${item.label}`).toBeGreaterThanOrEqual(item.minRatio);
        }
      }
    }
  });
});
