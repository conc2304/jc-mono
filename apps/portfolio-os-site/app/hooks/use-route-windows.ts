import { useEffect, useRef } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';

import { useWindowActions } from '@jc/file-system';

import { FileSystem } from '../data/file-system';
import { resolveLegacyRedirect, resolvePathSlugs } from '../data/routing-utils';

// Shared flag: true while openWindow calls are driven by the URL, so
// onOpenWindow in useWindowUrlSync can skip re-navigating.
export const urlDrivenOpenRef = { current: false };

// Set when a window updates the URL itself (in-window next/prev after replaceWindowContent, or an
// app syncing its own query such as the Ecopunk scene) — skip opening/focusing windows for that change.
// Only set it immediately before a navigate() that really changes the URL.
export const navigationUrlSyncRef = { current: false };

export function useRouteWindows() {
  const params = useParams();
  const { search } = useLocation();
  const navigate = useNavigate();
  const { openWindow } = useWindowActions();
  const splat = params['*'];
  const prevKey = useRef<string | undefined>(undefined);

  useEffect(() => {
    // A query change (e.g. ?scene=) on an already-open app re-runs this so the app's window is
    // restored and focused; the app reads the query itself.
    const key = `${splat ?? ''}${search}`;
    if (key === prevKey.current) return;
    prevKey.current = key;

    if (!splat) return;

    const slugs = splat.split('/').filter(Boolean);
    if (slugs.length === 0) return;

    if (navigationUrlSyncRef.current) {
      navigationUrlSyncRef.current = false;
      return;
    }

    const redirect = resolveLegacyRedirect(slugs, search, FileSystem);
    if (redirect) {
      navigate(redirect, { replace: true });
      return;
    }

    const items = resolvePathSlugs(slugs, FileSystem);
    urlDrivenOpenRef.current = true;
    items.forEach((item) => openWindow(item.id));
    urlDrivenOpenRef.current = false;
  }, [splat, search, navigate, openWindow]);
}
