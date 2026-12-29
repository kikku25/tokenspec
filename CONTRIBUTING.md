# Contributing to TokenSpec

Contributions are welcome! Here is how to get started locally:

## Development Setup

```bash
npm install
npm run dev
```

## Checks Before Opening a Pull Request

Run the full verification suite:

```bash
npm run typecheck
npm run lint
npm run test:run
npm run build
```

## Design & Code Principles

- Keep the playground **isolated**: studio chrome uses `--studio-*` variables and sample cards use `--tok-*` variables.
- Every curated preset in `src/data/presets.ts` must pass WCAG AA contrast targets in both Light and Dark modes (enforced by unit tests).
- Never render untrusted strings as raw HTML (`dangerouslySetInnerHTML`) or skip sanitizers (`src/lib/sanitize.ts`) in exporters.
- Keep dependencies minimal and bundle static so GitHub Pages deployment works with zero backend.
