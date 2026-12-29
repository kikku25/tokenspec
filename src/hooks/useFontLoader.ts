import { useEffect } from 'react';
import type { FontId } from '../types/tokens';
import { buildGoogleFontsUrl } from '../data/fonts';

const LINK_ATTR = 'data-tokenspec-fonts';

export function useFontLoader(fontIds: readonly FontId[]): void {
  const href = buildGoogleFontsUrl(fontIds);

  useEffect(() => {
    const existing = document.querySelector<HTMLLinkElement>(`link[${LINK_ATTR}]`);
    if (!href) {
      existing?.remove();
      return;
    }

    if (existing && existing.getAttribute('href') === href) {
      return;
    }

    const link = existing ?? document.createElement('link');
    link.rel = 'stylesheet';
    link.referrerPolicy = 'no-referrer';
    link.setAttribute(LINK_ATTR, 'true');
    link.href = href;
    if (!existing) {
      document.head.appendChild(link);
    }
  }, [href]);
}
