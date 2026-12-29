## Summary

Describe the change and why it improves TokenSpec.

## Checklist

- [ ] `npm run typecheck && npm run lint && npm run test:run && npm run build` passes cleanly
- [ ] Studio chrome (`--studio-*`) remains isolated from preview tokens (`--tok-*`)
- [ ] Any new or edited preset passes all 11 WCAG contrast checks in Light & Dark modes
- [ ] No `dangerouslySetInnerHTML` or sanitizer bypasses introduced
- [ ] Screenshots attached (Day & Night) for UI changes
