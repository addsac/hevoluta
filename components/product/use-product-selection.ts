'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

// Photos and formats can be selected independently. Only the product page has a shareable URL.
export function useProductSelection(inModal: boolean) {
  const routeParams = useSearchParams();
  const [search, setSearch] = useState(() => (inModal ? '' : routeParams.toString()));
  const params = new URLSearchParams(search);

  useEffect(() => {
    if (inModal) return;

    const restore = () => setSearch(window.location.search.slice(1));
    restore();
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [inModal, routeParams]);

  function select(name: string, value: string) {
    // Always merge into the live URL, since the other selector may have just updated it.
    const url = new URL(window.location.href);
    const next = inModal ? new URLSearchParams(search) : url.searchParams;
    next.set(name, value);
    setSearch(next.toString());

    if (!inModal) {
      // Keep Next's history entry intact without navigating or adding a Back step per click.
      window.history.replaceState(window.history.state, '', url);
      // Older App Router releases otherwise restore the initial URL after a cart server action.
      window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
    }
  }

  return { params, select };
}
