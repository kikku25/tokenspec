# TokenSpec — Live UI Token & `DESIGN.md` Generator

A zero-backend visual playground for designing crisp flat UI token systems. Flip Day/Night modes, dial in border radii and spacing density, tune dual-mode color palettes with live WCAG contrast auditing, test typography pairings on realistic sample cards, and export clean **CSS Variables**, **`DESIGN.md`**, **Tailwind v4 `@theme`**, or **W3C DTCG `tokens.json`**.

## Features

- **Day / Night Dual-Mode Editing:** Switch instantly between Light and Dark themes (`Alt+Shift+T` shortcut). Studio controls stay legible even if you test extreme or low-contrast preview colors.
- **8 Curated Flat Palettes + Generator:** Start from WCAG-verified presets (*Editorial Paper*, *Nordic Slate*, *Carbon Mint*, *Terracotta Studio*, *Cobalt Grid*, *Matcha Ink*, *Plum Paper*, *Amber Mono*), randomize cohesive flat dual-mode palettes, or sync accents between modes.
- **Live WCAG Contrast Guardrails:** Real-time contrast badges (`AAA`, `AA`, `AA Large`, `Fail`) across 8 foreground/background and soft-tinted pill/alert pairings with one-click HSL-preserving auto-fix.
- **Border Radius, Border & Spacing Dials:** Linked proportional radius scale (`sm`, `md`, `lg`, `full`) or custom per-token control, border style (`Hairline`, `Hard Offset`, `Borderless`), elevation mode (`Flat`, `Hard`, `Subtle`), and spacing base (`4px`, `6px`, `8px`).
- **Typography Scale & Font Pairings:** Curated Google Fonts plus system fallbacks loaded dynamically only when selected. Tune base size, modular scale ratio, heading/body weights, line height, and tracking.
- **Live Interactive Sample Cards:** Container-responsive (`Full`, `Tablet 720px`, `Mobile 390px`) Hero, Pricing, KPI Sparklines, Form Controls, Activity Feed, and Token Specimen cards driven exclusively by your exported tokens.
- **4 Export Formats:**
  - **CSS Variables (`tokens.css`)**: Clean `:root` and `[data-theme="dark"]` blocks, optional `prefers-color-scheme`, optional custom prefix, and optional starter helper classes.
  - **`DESIGN.md`**: Dual-layer spec with escaped YAML frontmatter (machine-readable tokens) plus human- and AI-agent-readable prose, verified contrast tables, component contracts, and Do/Don't guardrails for tools like Claude Code, Cursor, Codex, and Antigravity.
  - **Tailwind v4 (`theme.css`)**: `@custom-variant dark` + `@theme inline` tokens wired to non-circular backing variables.
  - **W3C DTCG 2025.10 (`tokens.json`)**: Structured `colorSpace: "srgb"` color values, `{ value, unit: "px" }` dimensions, and typography tokens with `$type` / `$value` / `$description`.
- **Undo/Redo, Persistence & URL Sharing:** Bounded 50-step undo/redo (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`) with drag coalescing, debounced `localStorage` persistence, and validated base64url hash sharing.
- **Hardened Against Bad Input:** Strict hex validation, CSS identifier prefix sanitization, YAML frontmatter breakout escaping, allowlisted fonts, bounded numeric clamping, safe filename slugification, and zero `dangerouslySetInnerHTML`.

## Getting Started

```bash
npm install
npm run dev
```

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite dev server |
| `npm run typecheck` | Run TypeScript strict type checking |
| `npm run lint` | Lint with ESLint |
| `npm run test:run` | Run Vitest unit tests once |
| `npm run build` | Typecheck and build production bundle to `dist/` |
| `npm run preview` | Preview the built production app locally |

## Using Exported `DESIGN.md` with AI Coding Agents

1. Export `DESIGN.md` and place it at the root of your repository.
2. Point your agent instruction file (`AGENTS.md`, `CLAUDE.md`, or editor rules) to it: *"Follow `DESIGN.md` for all colors, typography, spacing, border radii, and dark mode styling."*
3. Drop the exported `tokens.css` (or Tailwind v4 `theme.css`) into your global stylesheet.

## Deploying to GitHub Pages

This project builds with `base: './'` so it works cleanly under any GitHub Pages subpath. Enable **Settings -> Pages -> Source: GitHub Actions** and push to `main` to trigger `.github/workflows/pages.yml`.

## License

[MIT](./LICENSE)
