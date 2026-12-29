# Security Policy

## Reporting a Vulnerability

Please report security issues privately using GitHub Security Advisories at:
https://github.com/kikku25/tokenspec/security/advisories/new

Include a minimal reproduction (such as a malformed `#s=...` hash, import payload, or export name). We aim to acknowledge reports within 72 hours.

## Scope

In scope for TokenSpec (zero-backend static SPA):
- Input sanitizers (`src/lib/sanitize.ts`) and exporters (`src/lib/exporters/*`)
- Importers (`src/lib/importers/*`) and URL hash / `localStorage` decoding (`src/lib/storage.ts`)
- Content Security Policy (`index.html`) and declarative highlighter (`src/components/CodeViewer.tsx`)
