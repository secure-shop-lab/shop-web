'use client';

import { useEffect } from 'react';

/**
 * Removes ?token= from the address bar once the page has loaded, so the token
 * is not left in browser history, bookmarks or screenshots. The page keeps it
 * in memory. (Referrer-Policy: no-referrer on these pages stops it leaking in
 * the Referer header too.)
 */
export function useHideTokenFromUrl() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('token')) return;
    url.searchParams.delete('token');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }, []);
}
