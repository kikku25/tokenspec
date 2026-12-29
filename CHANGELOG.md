# Changelog

Notable changes to TokenSpec, following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and Semantic Versioning.

## [2.0.0] - 2026-12-29

### Added
- **Multi-scene previews:** SaaS Dashboard (collapsible sidebar, filterable/sortable table, confirmation modal), Cards, Interactive States, Docs, and OKLCH `50–950` Scales.
- **Day/Night split view & vision filters:** Side-by-side dual-mode rendering and `sRGB` SVG filters (`Protanopia`, `Deuteranopia`, `Tritanopia`, `Achromatopsia`).
- **Full-screen preview & resizable panes** persisted in `localStorage`.
- **OKLCH engine & APCA `Lc` contrast:** OKLCH gamut mapping, `50–950` ramps, brand-hex seed generator, locked color roles on randomize, and 11 audited pairings (adding `warning-soft`, `text/surfaceAlt`, and `muted/bg`).
- **5 archetypes:** SaaS App, Editorial, DevTool, E-Commerce, and Minimal.
- **New exporters:** `shadcn/ui globals.css` (OKLCH), Agents tab (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/design.mdc`, starter prompts), and `.zip` Repo Kit bundle.
- **Updated `DESIGN.md`:** Token reference map, component state recipes, WCAG + APCA table, anti-pattern checklist, target switcher, and optional embedded stylesheet (off by default).
- **Importers:** Paste CSS, Tailwind v4, shadcn OKLCH, DTCG JSON, Tailwind scale JSON, or `DESIGN.md`, plus client-side `<canvas>` image palette extraction.
- **Token drift linter:** Flags hardcoded hex colors (with nearest OKLab token suggestion), arbitrary Tailwind utilities, off-scale radii, blurred shadows, and missing dark-mode overrides, plus a copyable fix prompt.
- **UX:** `Ctrl/Cmd+K` command palette, local Saved Systems Library (`tokenspec-pack.json`), `Shift+?` shortcuts modal, hover token highlighting, and `?preset=` / `?mode=` / `?scene=` / `?export=` deep links.
- **Repository setup:** Issue/PR templates, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `site.webmanifest`, `robots.txt`, `sitemap.xml`, OG/Twitter meta tags, and CI-gated Pages deploys.

## [1.0.0] - 2026-12-29

### Added
- Initial release with isolated Day/Night studio, 8 flat presets, radius and typography controls, 4 exporters (`CSS Variables`, `DESIGN.md`, `Tailwind v4`, `W3C DTCG 2025.10`), undo/redo, URL hash sharing, CSP, and 29 unit tests.
