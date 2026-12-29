import { describe, expect, it } from 'vitest';
import {
  formatOklch,
  generateOklchScale,
  generatePaletteFromSeed,
  getApcaLc,
  hexToOklch,
  oklchToHex,
  oklabDistance,
  RAMP_STEPS,
} from '../color';
import { createDefaultState } from '../../data/presets';
import { autoImportTokens } from '../importers';
import { buildLintFixPrompt, lintSnippet } from '../lint';
import { generateShadcnTheme } from '../exporters/shadcn';
import { generateAgentSnippet } from '../exporters/agents';
import { generateDesignMd } from '../exporters/designMd';
import { buildZipArchive } from '../zip';

describe('OKLCH, APCA, import/export, and lint', () => {
  it('round-trips sRGB hex through OKLCH and produces monotonic 50-950 ramps', () => {
    for (const hex of ['#b5492b', '#24588c', '#0f7655', '#18181b', '#ffffff']) {
      const lch = hexToOklch(hex);
      const back = oklchToHex(lch);
      expect(oklabDistance(hex, back)).toBeLessThan(0.01);
    }
    expect(formatOklch('#ffffff')).toContain('oklch(');

    const scale = generateOklchScale('#2563eb', 'flat');
    for (let i = 1; i < RAMP_STEPS.length; i++) {
      const prevL = hexToOklch(scale[RAMP_STEPS[i - 1]!]).L;
      const currL = hexToOklch(scale[RAMP_STEPS[i]!]).L;
      expect(currL).toBeLessThan(prevL);
    }
  });

  it('computes signed APCA Lc values with expected polarity', () => {
    expect(getApcaLc('#000000', '#ffffff')).toBeGreaterThan(100);
    expect(getApcaLc('#ffffff', '#000000')).toBeLessThan(-100);
    expect(getApcaLc('#777777', '#777777')).toBe(0);
  });

  it('preserves locked roles and keeps unlocked companions readable when seeding a palette', () => {
    const base = createDefaultState();
    base.palettes.light.surface = '#111214';
    const palettes = generatePaletteFromSeed('#1d4ed8', '#15803d', base.palettes, {
      light: { primary: true, surface: true },
    });
    expect(palettes.light.primary).toBe(base.palettes.light.primary);
    expect(palettes.light.surface).toBe('#111214');
    expect(palettes.dark.primary).not.toBe(base.palettes.dark.primary);
  });

  it('round-trips shadcn OKLCH and DESIGN.md through autoImportTokens', () => {
    const base = createDefaultState();
    const custom = createDefaultState();
    custom.palettes.light.primary = '#1f4fd1';
    custom.shape.radius.md = 12;

    const mdRes = autoImportTokens(generateDesignMd(custom), base);
    expect(mdRes.source).toBe('design-md');
    expect(mdRes.state.palettes.light.primary).toBe('#1f4fd1');
    expect(mdRes.state.shape.radius.md).toBe(12);

    const shadcnRes = autoImportTokens(generateShadcnTheme(custom), base);
    expect(shadcnRes.source).toBe('css');
    expect(oklabDistance(shadcnRes.state.palettes.light.primary, '#1f4fd1')).toBeLessThan(0.01);
  });

  it('rejects oversized import payloads', () => {
    const base = createDefaultState();
    const res = autoImportTokens('a'.repeat(130_000), base);
    expect(res.matched).toHaveLength(0);
    expect(res.warnings[0]).toContain('safety limit');
  });

  it('detects hardcoded colors, arbitrary Tailwind, off-scale radii, blur shadows, and dark parity', () => {
    const state = createDefaultState();
    const sample = `:root {\n  --a: #fff;\n}\n.box {\n  background: #2563eb;\n  border-radius: 13px;\n  box-shadow: 0 8px 16px rgba(0,0,0,0.2);\n  backdrop-filter: blur(8px);\n}\n<div className="bg-[#ff0000]" />`;
    const issues = lintSnippet(sample, state);
    const rules = new Set(issues.map((i) => i.rule));
    expect(rules.has('hardcoded-color')).toBe(true);
    expect(rules.has('off-scale-radius')).toBe(true);
    expect(rules.has('forbidden-shadow')).toBe(true);
    expect(rules.has('backdrop-blur')).toBe(true);
    expect(rules.has('arbitrary-tailwind')).toBe(true);
    expect(rules.has('dark-parity')).toBe(true);

    const prompt = buildLintFixPrompt(issues, state);
    expect(prompt).toContain('var(--color-');
  });

  it('generates DESIGN.md, shadcn globals.css, agent snippets, and valid ZIP headers', () => {
    const state = createDefaultState();
    const md = generateDesignMd(state);
    expect(md).toContain('Token Reference Map');
    expect(md).toContain('Component State Recipes');
    expect(md).toContain('Anti-Pattern Regression Checklist');
    expect(md).not.toContain('## Embedded Stylesheet');

    const shadcn = generateShadcnTheme(state);
    expect(shadcn).toContain('--background: oklch(');
    expect(shadcn).toContain('--chart-1: oklch(');

    const mdc = generateAgentSnippet(state, 'cursor-mdc');
    expect(mdc).toContain('globs:');

    const zip = buildZipArchive([
      { name: 'DESIGN.md', content: md },
      { name: 'globals.css', content: shadcn },
    ]);
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
    expect(zip[2]).toBe(0x03);
    expect(zip[3]).toBe(0x04);
  });

  it('handles CSS re-import polarity, zero-radius shadcn output, YAML quoting, ZIP path sanitization, and lint edge cases', () => {
    const custom = createDefaultState();
    custom.name = 'Acme: #1 Brand';
    custom.palettes.light.bg = '#fafafa';
    custom.palettes.dark.bg = '#101112';
    custom.shape.radius = { sm: 0, md: 0, lg: 0, full: 0, linked: true };
    custom.shape.borderStyle = 'borderless';

    // Re-importing our CSS (including @media dark without :not) preserves light/dark separation.
    const cssBlock = /```css\n([\s\S]*?)```/.exec(
      generateDesignMd({ ...custom, exportOptions: { ...custom.exportOptions, embedCssTokens: true } }),
    )![1]!;
    const reimported = autoImportTokens(cssBlock, createDefaultState());
    expect(reimported.state.palettes.light.bg).toBe('#fafafa');
    expect(reimported.state.palettes.dark.bg).toBe('#101112');

    // Nested @media dark wrapping plain :root + :root.dark must still target dark.
    const nestedDark = `:root { --color-bg: #fefefe; }\n@media (prefers-color-scheme: dark) { :root { --color-bg: #0f0f10; } }`;
    const nestedRes = autoImportTokens(nestedDark, createDefaultState());
    expect(nestedRes.state.palettes.light.bg).toBe('#fefefe');
    expect(nestedRes.state.palettes.dark.bg).toBe('#0f0f10');

    // DESIGN.md tailwind target references --color-danger-soft and embeds theme.css.
    const twMd = generateDesignMd({
      ...custom,
      exportOptions: { ...custom.exportOptions, tokenTarget: 'tailwind', embedCssTokens: true },
    });
    expect(twMd).toContain('--color-danger-soft');
    expect(twMd).toContain('@theme inline {');

    const shadcn = generateShadcnTheme(custom);
    expect(shadcn).toContain('--radius-sm: 0px;');
    expect(shadcn).not.toContain('calc(var(--radius) - 4px)');
    expect(shadcn).toContain('outline-ring/50');

    const mdc = generateAgentSnippet(custom, 'cursor-mdc');
    expect(mdc).toContain('description: "Enforce Acme: #1 Brand design tokens');

    const zip = buildZipArchive([{ name: '....//etc/passwd', content: 'safe' }]);
    const zipText = new TextDecoder().decode(zip);
    expect(zipText).toContain('etc/passwd');
    expect(zipText).not.toContain('....');
    expect(zipText).not.toContain('//etc/passwd');

    const edgeCss = `:root { --a: #fff; }\n.dark-card { box-shadow: 2px 2px 0 #000, 0 8px 16px rgba(0,0,0,0.2); }\n[data-theme="dark"] { --a: #000; }\n// TODO #dead\n<a href="#top">Jump</a>\n<rect fill="url(#abc)" />\n.ok { box-shadow: none !important; }\n.arb { className="bg-[#2563eb]" }`;
    const issues = lintSnippet(edgeCss, createDefaultState());
    expect(issues.map((i) => i.rule)).toContain('forbidden-shadow');
    expect(issues.some((i) => i.match === '#top' || i.match === '#dead' || i.match === '#abc')).toBe(false);
    expect(issues.some((i) => i.rule === 'hardcoded-color' && i.match === '#2563eb')).toBe(false);
    expect(issues.some((i) => i.rule === 'arbitrary-tailwind' && i.match === 'bg-[#2563eb]')).toBe(true);
    expect(issues.some((i) => i.match === 'box-shadow: none !important')).toBe(false);
  });
});
