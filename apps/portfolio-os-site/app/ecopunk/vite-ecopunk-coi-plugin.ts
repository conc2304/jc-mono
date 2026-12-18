import type { Plugin } from 'vite';

/**
 * Apply COOP/COEP/CORP only under /modules/ecopunk/ so SharedArrayBuffer works
 * inside the runtime iframe without isolating the rest of DesktopOS.
 */
export function ecopunkCoiHeadersPlugin(): Plugin {
  const apply = (
    req: { url?: string },
    res: {
      setHeader: (k: string, v: string) => void;
      getHeader?: (k: string) => number | string | string[] | undefined;
    },
    next: () => void
  ) => {
    const url = req.url || '';
    const path = url.split('?')[0];
    // Delegate COI permission so eco iframes can isolate without COEP on the shell.
    const existing = String(res.getHeader?.('Permissions-Policy') ?? '');
    if (!existing.includes('cross-origin-isolated')) {
      res.setHeader(
        'Permissions-Policy',
        existing
          ? `${existing}, cross-origin-isolated=*`
          : 'cross-origin-isolated=*'
      );
    }
    if (path.startsWith('/modules/ecopunk/')) {
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    }
    if (path.endsWith('.wasm')) {
      res.setHeader('Content-Type', 'application/wasm');
    }
    next();
  };

  return {
    name: 'ecopunk-coi-headers',
    configureServer(server) {
      server.middlewares.use(apply);
    },
    configurePreviewServer(server) {
      server.middlewares.use(apply);
    },
  };
}
