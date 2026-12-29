# Changelog

All notable changes to TokenSpec are documented in this file. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and Semantic Versioning.

## [2.0.0] - 2026-12-29

### Added
- **Multi-Scene Preview Studio:** SaaS Dashboard Shell (collapsible sidebar, filterable/sortable table, interactive modal), Foundation Cards (fixed truncation bugs, all 4 semantic alerts, live audit KPI), Interactive States Matrix, Editorial Docs, and OKLCH `50–950` Tonal Scale Studio.
- **Day/Night Split View & Vision Deficiency Simulator:** Side-by-side dual-mode rendering plus SVG color-matrix filters (`Protanopia`, `Deuteranopia`, `Tritanopia`, `Achromatopsia`).
- **Zen Full-Screen Preview & Resizable Panes** persisted locally.
- **OKLCH Engine & APCA `Lc` Contrast:** Pure zero-dep OKLCH gamut mapping, `50–950` ramps, brand-hex seed generator, locked color roles during randomize, and APCA readout alongside WCAG 2.2 (now checking 11 pairings including `warning-soft`, `text/surfaceAlt`, and `muted/bg`).
- **5 Full-System Archetypes:** SaaS App, Editorial, DevTool, E-Commerce, and Minimal.
- **New Exporters:** `shadcn/ui globals.css` (OKLCH), AI Agent Pack (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/design.mdc`, Starter Prompt), and zero-dep `.zip` Repo Kit bundle.
- **Upgraded `DESIGN.md` v2:** Token Reference Map, Component State Recipes, APCA + WCAG table, greppable Anti-Pattern Checklist, `tokenTarget` switcher, and `embedCssTokens` toggle (default `false`).
- **Zero-Dep Importers:** Paste CSS / Tailwind v4 / shadcn OKLCH / DTCG JSON / Tailwind scale JSON / `DESIGN.md`, plus 100% local `<canvas>` image palette extraction.
- **Token Drift Linter:** Flags hardcoded hex colors (with nearest OKLab token suggestions), off-scale radii, arbitrary Tailwind values, blurred shadows, and missing dark parity — plus **Copy Fix Prompt for AI Agent**.
- **Power-User UX:** `Cmd/Ctrl+K` Command Palette, no-account local Saved Systems Library (`tokenspec-pack.json`), `?` Keyboard Shortcuts modal, Hover-to-Highlight X-Ray, and `?preset=` / `?mode=` / `?scene=` / `?export=` deep links.
- **OSS Polish:** Issue & PR templates, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `site.webmanifest`, `robots.txt`, `sitemap.xml`, OG/Twitter meta tags, and CI-gated Pages deploys.

## [1.0.0] - 2026-12-29

### Added
- Initial release with isolated Day/Night studio, 8 flat WCAG-verified presets, border radius & typography controls, 4 exporters (`CSS Variables`, `DESIGN.md`, `Tailwind v4`, `W3C DTCG 2025.10`), undo/redo, URL hash sharing, CSP, and 29 unit tests.
