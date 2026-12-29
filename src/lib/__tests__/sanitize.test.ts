import { describe, expect, it } from 'vitest';
import {
  cssVarName,
  escapeCssComment,
  escapeMarkdownHeading,
  quoteYamlString,
  sanitizeCssPrefix,
  sanitizeState,
  sanitizeSystemName,
  slugify,
} from '../sanitize';

describe('sanitization & validation', () => {
  it('blocks CSS injection and trailing hyphens in custom variable prefixes', () => {
    expect(sanitizeCssPrefix('ui')).toBe('ui');
    expect(sanitizeCssPrefix('My_App--01')).toBe('myapp-01');
    expect(sanitizeCssPrefix('foo: red; } body {')).toBe('fooredbody');
    expect(sanitizeCssPrefix('123brand')).toBe('brand');
    expect(sanitizeCssPrefix('---')).toBe('');
    expect(sanitizeCssPrefix('abcdefghijklmnopqrs-u')).toBe('abcdefghijklmnopqrs');
    expect(cssVarName('color-primary', 'foo; } body {')).toBe('--foobody-color-primary');
    expect(cssVarName('color-primary', '')).toBe('--color-primary');
  });

  it('neutralizes CSS comment breakouts and Markdown/HTML markup in system names', () => {
    const evilCss = 'Demo */ .injected { color: red } /*';
    expect(sanitizeSystemName(evilCss)).not.toContain('*/');
    expect(sanitizeSystemName(evilCss)).not.toContain('/*');
    expect(escapeCssComment(evilCss)).not.toContain('*/');
    expect(escapeCssComment(evilCss)).not.toContain('/*');

    const evilMd = 'App [link](https://evil.test) <script>';
    expect(escapeMarkdownHeading(evilMd)).toContain('\\[link\\]');
    expect(escapeMarkdownHeading(evilMd)).toContain('\\<script\\>');
  });

  it('neutralizes YAML frontmatter breakouts, Unicode line breaks, bidi chars, and lone surrogates', () => {
    const evil = 'Safe\n---\nevil: true\n---\n\u2028\u202E\u0085';
    expect(sanitizeSystemName(evil)).not.toContain('\n');
    expect(sanitizeSystemName(evil)).not.toContain('---');
    expect(sanitizeSystemName(evil)).not.toContain('\u2028');
    expect(sanitizeSystemName(evil)).not.toContain('\u202E');
    const quoted = quoteYamlString(evil);
    expect(quoted.startsWith('"')).toBe(true);
    expect(quoted.endsWith('"')).toBe(true);
    expect(quoted).not.toContain('\n');
    expect(quoted).not.toContain('---');
    expect(quoted).not.toContain('\u2028');
    expect(quoted).not.toContain('\u0085');

    // Emoji crossing max code-unit length must not leave lone surrogates.
    const emojiEdge = 'a'.repeat(59) + '🎨';
    const safeEmoji = sanitizeSystemName(emojiEdge);
    expect(safeEmoji.endsWith('🎨')).toBe(true);
  });

  it('slugifies safely and guards reserved Windows device names', () => {
    expect(slugify('Editorial Paper!')).toBe('editorial-paper');
    expect(slugify('../../etc/passwd')).toBe('etc-passwd');
    expect(slugify('   !!!   ')).toBe('design-system');
    expect(slugify('Café Studio')).toBe('cafe-studio');
    expect(slugify('CON')).toBe('con-system');
    expect(slugify('nul')).toBe('nul-system');
    expect(slugify('COM¹')).toBe('com1-system');
  });

  it('rejects prototype pollution, invalid fonts, invalid hex, and clamps/rounds numbers', () => {
    const malicious = JSON.parse(`{
      "__proto__": { "polluted": true },
      "name": "Bad\\u0000Name\\n---\\nx: 1",
      "mode": "rainbow",
      "activePresetId": "does-not-exist",
      "palettes": {
        "light": {
          "primary": "url(javascript:alert(1))",
          "bg": "#abc"
        }
      },
      "shape": {
        "radius": { "md": 99999, "sm": -50, "linked": "yes" },
        "borderWidth": 1.73,
        "borderStyle": "neon",
        "elevation": "glow",
        "spacingBase": 99
      },
      "typography": {
        "displayFont": "comic-sans-evil",
        "baseSize": 200,
        "scaleRatio": 99,
        "headingWeight": 1200,
        "lineHeight": 5.0,
        "headingTracking": -10
      },
      "exportOptions": {
        "cssPrefix": "x; } *{display:none}"
      }
    }`);

    const clean = sanitizeState(malicious);
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
    expect(clean.name).not.toContain('\n');
    expect(clean.name).not.toContain('---');
    expect(clean.mode).toBe('light');
    expect(clean.palettes.light.bg).toBe('#aabbcc');
    expect(clean.palettes.light.primary).toBe('#b5492b');
    expect(clean.shape.radius.md).toBe(32);
    expect(clean.shape.radius.sm).toBe(0);
    expect(clean.shape.borderWidth).toBe(1.5);
    expect(clean.shape.borderStyle).toBe('hairline');
    expect(clean.shape.elevation).toBe('none');
    expect(clean.shape.spacingBase).toBe(4);
    expect(clean.typography.displayFont).toBe('space-grotesk');
    expect(clean.typography.baseSize).toBe(18);
    expect(clean.typography.scaleRatio).toBe(1.25);
    expect(clean.typography.headingWeight).toBe(800);
    expect(clean.typography.lineHeight).toBe(1.85);
    expect(clean.typography.headingTracking).toBe(-0.05);
    expect(clean.exportOptions.cssPrefix).toBe('xdisplaynone');
  });
});
