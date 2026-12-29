<div align="center">

<img src="./docs/logo.svg" alt="TokenSpec v2.0" width="240" />

### Design flat UI token systems across real product scenes. Export WCAG/APCA-verified CSS, Tailwind v4, shadcn/ui OKLCH, W3C DTCG JSON, and AI-ready `DESIGN.md` v2.

<p>
  <a href="https://kikku25.github.io/tokenspec/"><strong>Try Live Playground →</strong></a>
  ·
  <a href="#features">Features</a>
  ·
  <a href="#using-with-ai-coding-agents">AI Agent Setup</a>
  ·
  <a href="#submit-a-preset">Submit a Preset</a>
</p>

<p>
  <a href="https://github.com/kikku25/tokenspec/actions/workflows/ci.yml"><img src="https://github.com/kikku25/tokenspec/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://kikku25.github.io/tokenspec/"><img src="https://github.com/kikku25/tokenspec/actions/workflows/pages.yml/badge.svg" alt="Deploy to GitHub Pages" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/kikku25/tokenspec?style=flat-square" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/backend-none-18181b?style=flat-square" alt="Zero Backend" />
  <img src="https://img.shields.io/badge/bundle-137_KB_gzip-2f5d62?style=flat-square" alt="Bundle ~137 KB gzip" />
</p>

</div>

---

| Day Mode (Dashboard Scene) | Night Mode (Dashboard Scene) |
| :---: | :---: |
| <img src="./docs/preview-light.png" alt="TokenSpec Dashboard Scene in Day Mode" /> | <img src="./docs/preview-dark.png" alt="TokenSpec Dashboard Scene in Night Mode" /> |

<p align="center">
  <img src="./docs/preview-scales.png" alt="OKLCH 50-950 Tonal Scale Studio with APCA Lc badges" width="96%" />
</p>

## Why TokenSpec?

Most color pickers stop at 5 hex swatches. Most token CLI tools require config files before you can see a pixel. **TokenSpec** sits at the exact workflow modern frontend teams and AI coding agents need:

| Capability | TokenSpec v2 | Realtime Colors | shadcn / tweakcn | Style Dictionary |
| :--- | :--- | :--- | :--- | :--- |
| Multi-scene real app previews | **Yes (5 scenes + Split View)** | Landing page focus | Theme cards | No (CLI-only) |
| OKLCH `50–950` ramps + Brand Seed | **Yes (pure zero-dep math)** | No | Varies | Via plugin |
| Soft-pill WCAG 2.2 + APCA `Lc` audit | **Yes (11 pairs + auto-fix)** | Partial | No | Via plugin |
| Client-side image & code importer | **Yes (CSS/TW/shadcn/DTCG/MD/Image)** | No | Partial | Input JSON |
| Built-in token drift linter + AI fix prompt | **Yes** | No | No | No |
| `DESIGN.md` v2 + `AGENTS.md` / `.mdc` pack | **Yes** | No | No | No |
| Tailwind v4 + shadcn/ui OKLCH + DTCG 2025.10 | **Yes (plus 1-click `.zip` kit)** | No | shadcn/TW focus | Via transforms |
| Backend / account required | **None (100% static SPA)** | None | None | Local Node |

## Features

- **5 Real Product Scenes + Day/Night Split View:** Stress-test tokens across a **SaaS Dashboard Shell** (collapsible sidebar, filterable/sortable table, interactive modal), **Foundation Cards**, **Interactive States Matrix** (`default`, `hover`, `active`, `focus`, `disabled`, `loading`, `error`), **Editorial Docs** (`65ch` measure, sticky TOC, code/tables), and **OKLCH `50–950` Tonal Scales** — single mode or side-by-side Day vs. Night.
- **Vision Deficiency Simulator & X-Ray Highlighting:** Built-in `sRGB` SVG color-matrix simulation (`Protanopia`, `Deuteranopia`, `Tritanopia`, `Achromatopsia`) plus hover-to-highlight token mapping across the preview canvas.
- **OKLCH Color Engine, Brand Seed & Role Locks:** Generate perceptually uniform dual-mode flat palettes from any brand hex, lock individual roles during `Randomize`, and toggle **WCAG 2.2** ratios vs. **APCA `Lc`** across 11 pairings (including soft-tinted `accent`, `success`, `warning`, and `danger` pills/alerts).
- **5 Full-System Archetypes + 8 Flat Presets:** Jump between *SaaS App*, *Editorial*, *DevTool*, *E-Commerce*, and *Minimal* (bundles palette + shape + borders + spacing + motion + font pairing), or share deep links via `?preset=nordic-slate&mode=dark&scene=dashboard&export=shadcn`.
- **6 Export Formats + One-Click `.zip` Repo Kit:**
  - **CSS Variables (`tokens.css`)**: Hex or **OKLCH** output, derived hover/active/soft/focus/motion tokens, optional `prefers-color-scheme`, custom prefix, and starter classes.
  - **`DESIGN.md` v2**: Lean-by-default YAML frontmatter, Token Reference Map, Component State Recipes, WCAG + APCA tables, greppable Anti-Pattern Checklist, and `tokenTarget` switcher (`css` / `tailwind` / `shadcn`).
  - **Tailwind v4 (`theme.css`)**: Non-circular `@theme inline` + `@custom-variant dark`.
  - **shadcn/ui (`globals.css`)**: Drop-in OKLCH theme ready for React/Next.js apps.
  - **W3C DTCG 2025.10 (`tokens.json`)**: Structured `colorSpace: "srgb"` and `{ value, unit: "px" }` tokens.
  - **AI Agent Pack**: `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/design.mdc`, and task-specific Starter Build Prompts.
- **Round-Trip Importers (100% Local):** Paste existing **CSS vars**, **Tailwind v4**, **shadcn OKLCH**, **DTCG JSON**, **Tailwind 50–950 JSON**, or **`DESIGN.md`**, or extract a palette directly from a PNG/JPEG/WebP/GIF screenshot via client-side `<canvas>`.
- **Built-In Token Drift Linter:** Paste CSS/TSX/HTML to flag hardcoded hex codes (suggesting nearest OKLab token), arbitrary Tailwind values, off-scale radii, blurred shadows, and missing dark-mode parity — then click **Copy Fix Prompt for AI Agent**.
- **Power-User Studio:** `Ctrl/Cmd+K` Command Palette, Zen full-screen preview, keyboard-accessible resizable panes, 50-step Undo/Redo, no-account local Saved Systems Library (`tokenspec-pack.json` import/export), and `Shift+?` keyboard shortcuts sheet.
- **Hardened & Minimal:** Only **3 runtime deps** (`react`, `react-dom`, `lucide-react`), strict CSP, zero `dangerouslySetInnerHTML`, linear CSS comment scanner, YAML/CSS/ZIP path sanitizers, and modal focus trapping.

## Using with AI Coding Agents

1. Export **`DESIGN.md`** and your preferred token stylesheet (`tokens.css`, `theme.css`, or `globals.css`) — or click the **Repo Kit (`.zip`)** button in the Export header to grab all 7 files at once.
2. Drop the rule snippet from the **Agents** tab into your repo:
   - **Claude Code:** `CLAUDE.md`
   - **Codex / Antigravity / general:** `AGENTS.md`
   - **Cursor:** `.cursor/rules/design.mdc`
3. Paste generated UI back into **Lint** anytime to catch drift and copy a line-numbered fix prompt.

<details>
<summary><strong>See sample generated <code>DESIGN.md</code> v2 output (Editorial Paper)</strong></summary>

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

## Anti-Pattern Regression Checklist (AI Agents)
- [ ] Zero raw `#hex` / `rgb()` / `hsl()` literals inside component files.
- [ ] Zero blurred `box-shadow`, glow effects, or `backdrop-filter: blur`.
- [ ] Every new view verified in both Light and Dark mode (>= 4.5:1 normal text).
```

</details>

## Submit a Preset

Have a tasteful flat palette? Open a [Preset Submission issue](https://github.com/kikku25/tokenspec/issues/new?template=preset-submission.yml) or PR adding it to `src/data/presets.ts` (see [CONTRIBUTING.md](./CONTRIBUTING.md)). CI automatically verifies all 11 WCAG contrast pairings across Light and Dark modes.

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

- [ ] Split `src/data/presets/` into individual drop-in JSON files for zero-conflict community PRs
- [ ] Zero-dependency `tokenspec` CLI (`init`, `check --json`, `export`) + GitHub Action for PR drift gating
- [ ] Optional offline PWA precache service worker
- [ ] Preset-vs-preset live Visual Diff overlay

## Security & License

See [SECURITY.md](./SECURITY.md) for responsible disclosure, [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md), and [CHANGELOG.md](./CHANGELOG.md). Released under the [MIT License](./LICENSE).
