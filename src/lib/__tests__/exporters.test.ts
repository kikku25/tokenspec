import { describe, expect, it } from 'vitest';
import { createDefaultState } from '../../data/presets';
import { generateCssVariables } from '../exporters/css';
import { generateDesignMd } from '../exporters/designMd';
import { generateTailwindV4Theme } from '../exporters/tailwind';
import { generateDtcgJson } from '../exporters/dtcg';

describe('exporters', () => {
  it('generates clean CSS variables with optional prefix, media query, and light reset', () => {
    const state = createDefaultState();
    state.name = 'Acme */ .evil { display: none } /*';
    state.exportOptions.cssPrefix = 'acme';
    state.exportOptions.includeUtilityHelpers = true;
    const css = generateCssVariables(state);
    expect(css).toContain('[data-theme="light"] {');
    expect(css).toContain('--acme-color-primary: #b5492b;');
    expect(css).toContain('[data-theme="dark"] {');
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain('.ui-button-primary');
    expect(css.split('\n')[0]).not.toContain('*/ .evil');
  });

  it('keeps hard-offset shadows consistent across CSS, Tailwind v4, DESIGN.md, and DTCG JSON', () => {
    const state = createDefaultState();
    state.shape.borderStyle = 'hard-offset';
    state.shape.elevation = 'none';
    state.exportOptions.embedCssTokens = true;

    const css = generateCssVariables(state);
    const tw = generateTailwindV4Theme(state);
    const md = generateDesignMd(state);
    const dtcg = JSON.parse(generateDtcgJson(state)) as {
      $extensions: { 'tokenspec.meta': { shadows: { light: { sm: string }; dark: { sm: string } } } };
    };

    expect(css).toContain(`--shadow-sm: 3px 3px 0px ${state.palettes.light.border};`);
    expect(css).toContain(`--shadow-sm: 3px 3px 0px ${state.palettes.dark.border};`);
    expect(tw).toContain(`--elev-sm: 3px 3px 0px ${state.palettes.light.border};`);
    expect(md).toContain(`--shadow-sm: 3px 3px 0px ${state.palettes.light.border};`);
    expect(dtcg.$extensions['tokenspec.meta'].shadows.light.sm).toBe(`3px 3px 0px ${state.palettes.light.border}`);
  });

  it('generates DESIGN.md with safe YAML frontmatter, escaped heading, and embedded tokens', () => {
    const state = createDefaultState();
    state.name = 'Acme "UI" [x]\n---\ninjected: true';
    state.exportOptions.cssPrefix = 'ds';
    state.shape.borderWidth = 2;
    const md = generateDesignMd(state);
    const frontmatterMatches = md.match(/^---$/gm);
    expect(frontmatterMatches).toHaveLength(2);
    expect(md).toContain('colors:');
    expect(md).toContain('--ds-color-primary');
    expect(md).toContain('\\[x\\]');
    expect(md).toContain('2px hairline borders');
    expect(md).not.toContain('\ninjected: true');
  });

  it('adds a contrast warning in DESIGN.md when a palette fails targets', () => {
    const state = createDefaultState();
    state.palettes.light.text = '#dddddd';
    const md = generateDesignMd(state);
    expect(md).toContain('Contrast Warning:');
  });

  it('generates Tailwind v4 @theme inline block without circular var() references or invalid keys', () => {
    const state = createDefaultState();
    const tw = generateTailwindV4Theme(state);
    expect(tw).toContain('@import "tailwindcss";');
    expect(tw).toContain('@custom-variant dark');
    expect(tw).toContain('@theme inline {');
    expect(tw).toContain('--color-primary: var(--primary);');
    expect(tw).toContain('--shadow-sm: var(--elev-sm);');
    expect(tw).not.toContain('--color-primary: var(--color-primary);');
    expect(tw).not.toContain('--shadow-sm: var(--shadow-sm);');
    expect(tw).not.toContain('--border-width-default');
  });

  it('generates spec-compliant W3C DTCG 2025.10 JSON with structured color and dimension objects', () => {
    const state = createDefaultState();
    const raw = generateDtcgJson(state);
    const parsed = JSON.parse(raw) as {
      color: { $type: string; light: { primary: { $value: { colorSpace: string; hex: string; components: number[] } } } };
      dimension: { radius: { sm: { $value: { value: number; unit: string } } } };
      typography: { h1: { $value: { fontSize: { value: number; unit: string }; letterSpacing: { value: number; unit: string } } } };
    };
    expect(parsed.color.$type).toBe('color');
    expect(parsed.color.light.primary.$value.colorSpace).toBe('srgb');
    expect(parsed.color.light.primary.$value.hex).toBe('#b5492b');
    expect(parsed.color.light.primary.$value.components).toHaveLength(3);
    expect(parsed.dimension.radius.sm.$value).toEqual({ value: 4, unit: 'px' });
    expect(parsed.typography.h1.$value.fontSize.unit).toBe('px');
    expect(parsed.typography.h1.$value.letterSpacing.unit).toBe('px');
    expect(raw).not.toContain('"em"');
  });
});
