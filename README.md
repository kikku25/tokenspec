<div align="center">

<img src="./docs/logo.svg" alt="TokenSpec" width="240" />

### Visual editor for flat light/dark UI token systems. Exports CSS variables, Tailwind v4, shadcn/ui OKLCH, W3C DTCG JSON, and `DESIGN.md`.

<p>
  <a href="https://kikku25.github.io/tokenspec/"><strong>Open Playground →</strong></a>
  ·
  <a href="#features">Features</a>
  ·
  <a href="#using-with-coding-agents">Coding Agents</a>
  ·
  <a href="#submit-a-preset">Submit a Preset</a>
</p>

<p>
  <a href="https://github.com/kikku25/tokenspec/actions/workflows/ci.yml"><img src="https://github.com/kikku25/tokenspec/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://kikku25.github.io/tokenspec/"><img src="https://github.com/kikku25/tokenspec/actions/workflows/pages.yml/badge.svg" alt="Deploy to GitHub Pages" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/kikku25/tokenspec?style=flat-square" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/backend-none-18181b?style=flat-square" alt="No backend" />
  <img src="https://img.shields.io/badge/bundle-138_KB_gzip-2f5d62?style=flat-square" alt="Bundle size" />
</p>

</div>

---

| Day Mode (Dashboard) | Night Mode (Dashboard) |
| :---: | :---: |
| <img src="./docs/preview-light.png" alt="TokenSpec Dashboard in Day Mode" /> | <img src="./docs/preview-dark.png" alt="TokenSpec Dashboard in Night Mode" /> |

<p align="center">
  <img src="./docs/preview-scales.png" alt="OKLCH 50-950 Tonal Scales with APCA Lc values" width="96%" />
</p>

## Why TokenSpec?

Color pickers give you 5 swatches; token CLIs need config before you can preview anything. **TokenSpec** lets you inspect tokens in realistic UI layouts and export clean specs directly:

| Capability | TokenSpec | Realtime Colors | shadcn / tweakcn | Style Dictionary |
| :--- | :--- | :--- | :--- | :--- |
| Multi-scene UI previews | **Yes (5 scenes + Split View)** | Landing page focus | Theme cards | No (CLI-only) |
| OKLCH `50–950` ramps + Brand Seed | **Yes** | No | Varies | Via plugin |
| Soft-pill WCAG 2.2 + APCA `Lc` audit | **Yes (11 pairs + auto-fix)** | Partial | No | Via plugin |
| Client-side image & code importer | **Yes (CSS/TW/shadcn/DTCG/MD/Image)** | No | Partial | Input JSON |
| Token drift linter + fix prompt | **Yes** | No | No | No |
| `DESIGN.md` + `AGENTS.md` / `.mdc` pack | **Yes** | No | No | No |
| Tailwind v4 + shadcn/ui OKLCH + DTCG 2025.10 | **Yes (plus `.zip` kit)** | No | shadcn/TW focus | Via transforms |
| Backend / account required | **None (static SPA)** | None | None | Local Node |

## Features

- **5 UI Scenes + Day/Night Split View:** Preview tokens across a **SaaS Dashboard** (collapsible sidebar, filterable/sortable table, confirmation modal), **Cards**, **Interactive States** (`default`, `hover`, `active`, `focus`, `disabled`, `loading`, `error`), **Docs** (configurable measure, sticky TOC, code/tables), and **OKLCH `50–950` Scales**, in single or side-by-side light/dark view.
- **Vision Simulation & Token Highlighting:** Built-in `sRGB` SVG color-matrix filters (`Protanopia`, `Deuteranopia`, `Tritanopia`, `Achromatopsia`) plus hover-to-highlight token mapping on the preview canvas.
- **OKLCH Color Engine, Brand Seed & Role Locks:** Generate dual-mode flat palettes from any brand hex, lock individual roles during `Randomize`, and toggle **WCAG 2.2** ratios vs. **APCA `Lc`** across 11 pairings (including soft-tinted `accent`, `success`, `warning`, and `danger` pills/alerts).
- **5 Archetypes + 8 Flat Presets:** Switch between *SaaS App*, *Editorial*, *DevTool*, *E-Commerce*, and *Minimal* (bundles palette, shape, borders, spacing, motion, and fonts), or share deep links like `?preset=nordic-slate&mode=dark&scene=dashboard&export=shadcn`.
- **6 Export Formats + `.zip` Repo Kit:**
  - **CSS Variables (`tokens.css`)**: Hex or **OKLCH** output, derived hover/active/soft/focus/motion vars, optional `prefers-color-scheme`, prefix, and starter classes.
  - **`DESIGN.md`**: YAML frontmatter, token reference map, component state recipes, WCAG + APCA tables, anti-pattern checklist, target switcher (`css` / `tailwind` / `shadcn`), and optional embedded stylesheet (off by default).
  - **Tailwind v4 (`theme.css`)**: Non-circular `@theme inline` + `@custom-variant dark`.
  - **shadcn/ui (`globals.css`)**: Drop-in OKLCH variables for React/Next.js apps.
  - **W3C DTCG 2025.10 (`tokens.json`)**: Structured `colorSpace: "srgb"` and `{ value, unit: "px" }` tokens.
  - **Agents Tab**: `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/design.mdc`, and task-specific starter prompts.
- **Importers (client-side):** Paste existing **CSS vars**, **Tailwind v4**, **shadcn OKLCH**, **DTCG JSON**, **Tailwind 50–950 JSON**, or **`DESIGN.md`**, or extract a palette locally from a PNG/JPEG/WebP/GIF screenshot via `<canvas>`.
- **Token Drift Linter:** Paste CSS/TSX/HTML to flag hardcoded hex colors (suggesting nearest OKLab token), arbitrary Tailwind values, off-scale radii, blurred shadows, and missing dark-mode overrides, with a copyable fix prompt.
- **Studio UX:** `Ctrl/Cmd+K` command palette, full-screen preview, keyboard-accessible resizable panes, 50-step Undo/Redo, local Saved Systems Library (`tokenspec-pack.json` import/export), and `Shift+?` shortcuts sheet.
- **Small Footprint:** 3 runtime deps (`react`, `react-dom`, `lucide-react`), strict CSP, no `dangerouslySetInnerHTML`, input sanitizers, and modal focus trapping.

## Using with Coding Agents

1. Export **`DESIGN.md`** and your preferred token stylesheet (`tokens.css`, `theme.css`, or `globals.css`), or download the **Repo Kit (`.zip`)** from the Export header (7 files; `CLAUDE.md` is copied separately from the Agents tab).
2. Drop the rule snippet from the **Agents** tab into your repo:
   - **Claude Code:** `CLAUDE.md`
   - **Codex / other agents:** `AGENTS.md`
   - **Cursor:** `.cursor/rules/design.mdc`
3. Paste generated UI back into **Lint** to catch drift and copy a line-numbered fix prompt.

<details>
<summary><strong>Sample <code>DESIGN.md</code> output (Editorial Paper)</strong></summary>

```markdown
---
name: "Editorial Paper"
slug: "editorial-paper"
default_mode: "light"
token_target: "css"
border_style: "hairline"
elevation: "none"
---

# Editorial Paper — Design System Spec

## Component State Recipes
| Component | Default | Hover | Active | Focus-Visible |
| :--- | :--- | :--- | :--- | :--- |
| Primary Button | bg `var(--color-primary)`, fg `var(--color-primary-text)` | bg `var(--color-primary-hover)` | bg `var(--color-primary-active)` | outline 2px `var(--focus-ring)` +2px |

## Anti-Pattern Regression Checklist
- [ ] Zero raw `#hex` / `rgb()` / `hsl()` literals inside component files.
- [ ] Zero blurred `box-shadow`, glow effects, or `backdrop-filter: blur`.
- [ ] Every new view verified in both Light and Dark mode (>= 4.5:1 normal text).
```

</details>

## Submit a Preset

Have a flat palette to share? Open a [Preset Submission issue](https://github.com/kikku25/tokenspec/issues/new?template=preset-submission.yml) or PR adding it to `src/data/presets.ts` (see [CONTRIBUTING.md](./CONTRIBUTING.md)). CI verifies all 11 WCAG contrast pairings across Light and Dark modes.

## Local Development

<details>
<summary>Commands</summary>

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run test:run
npm run build
```

</details>

## Roadmap

- [ ] Split `src/data/presets/` into individual JSON files for low-conflict preset PRs
- [ ] Standalone `tokenspec` CLI (`init`, `check --json`, `export`) + GitHub Action for PR drift checks
- [ ] Optional offline PWA precache service worker
- [ ] Preset-vs-preset live visual diff overlay

## Security & License

See [SECURITY.md](./SECURITY.md), [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md), and [CHANGELOG.md](./CHANGELOG.md). Released under the [MIT License](./LICENSE).
