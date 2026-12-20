import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import { useLocation, useNavigate } from 'react-router';

import {
  ECOPUNK_APP_PATH,
  ECOPUNK_DEFAULT_SCENE,
  ECOPUNK_DEFAULT_SKIN,
  ECOPUNK_SCENES,
  type EcopunkLaunchMode,
  ecopunkMediaCatalogUrl,
  ecopunkSceneUrl,
  parseEcopunkQuery,
  sceneTitle,
  withScene,
} from '../../ecopunk/scenes';
import {
  ECOPUNK_PACKAGE_AVAILABLE,
  ECOPUNK_PACKAGE_BASE,
  ECOPUNK_PACKAGE_DIGEST,
  ECOPUNK_PACKAGE_WASM_SHA256,
} from '../../ecopunk/staged-package';
import { navigationUrlSyncRef } from '../../hooks/use-route-windows';

type HostPhase =
  | 'probing'
  | 'loading'
  | 'runtime-initialized'
  | 'ready'
  | 'error'
  | 'missing';

/** Runtime → host messages (docs/phase4-web-runtime/host-contract.md in the ecopunk repo). */
type RuntimeMessage = {
  source?: string;
  session?: string;
  type?: string;
  trigger?: string;
  text?: string;
  code?: string;
  stage?: string;
  message?: string;
  requestId?: string;
  sceneId?: string;
  cause?: 'launch' | 'host' | 'user' | 'rotation';
  unchanged?: boolean;
  selectionAvailable?: boolean;
  scenes?: { id: string; displayName: string }[];
};

type Launch = {
  session: string;
  mode: EcopunkLaunchMode;
  scene: string;
  attempt: number;
};

type Notice =
  | { kind: 'invalid'; requested: string }
  | { kind: 'rejected'; scene: string; code: string };

const BOOT_TIMEOUT_MS = 90_000;
const SUPPORTED = ECOPUNK_SCENES.map((s) => s.id);

let sessionCounter = 0;
function newSession(): string {
  sessionCounter += 1;
  return `s${Date.now().toString(36)}-${sessionCounter}`;
}

/** The package may be served from another origin (R2 in production) or this site (local staging). */
function runtimeOrigin(): string {
  return new URL(ECOPUNK_PACKAGE_BASE || '/', window.location.origin).origin;
}

function buildLaunchUrl(launch: Launch): string {
  const params = new URLSearchParams({
    mode: launch.mode,
    scene: launch.scene,
    skin: ECOPUNK_DEFAULT_SKIN,
    embed: '1',
    session: launch.session,
    // Cross-origin runtimes cannot read the parent's origin, and referrers may be stripped.
    hostOrigin: window.location.origin,
  });
  const catalog = ecopunkMediaCatalogUrl();
  if (catalog) params.set('catalog', catalog);
  return `${ECOPUNK_PACKAGE_BASE}/index.html?${params.toString()}`;
}

function isOwnRoute(pathname: string): boolean {
  return pathname.replace(/\/+$/, '') === ECOPUNK_APP_PATH;
}

function initialLaunch(
  pathname: string,
  search: string
): {
  launch: Launch;
  notice: Notice | null;
} {
  const q = isOwnRoute(pathname) ? parseEcopunkQuery(search, SUPPORTED) : null;
  const scene = q?.sceneValid && q.scene ? q.scene : ECOPUNK_DEFAULT_SCENE;
  return {
    launch: {
      session: newSession(),
      mode: q?.mode ?? 'installation',
      scene,
      attempt: 0,
    },
    notice:
      q?.scene && !q.sceneValid
        ? { kind: 'invalid', requested: q.scene }
        : null,
  };
}

/**
 * DesktopOS host for the single Ecopunk Video Collage application. One iframe (one Wasm session) per
 * window; scene changes travel over postMessage and never touch the iframe's src or key. A new
 * session starts only on first open, Retry, or the standalone/installation mode boundary.
 * React owns launch intent, the URL and loading/retry; the runtime owns scenes, HUD and playback.
 */
export function EcopunkRuntimeHost() {
  const theme = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const [initial] = useState(() =>
    initialLaunch(location.pathname, location.search)
  );
  const [launch, setLaunch] = useState<Launch>(initial.launch);
  const [notice, setNotice] = useState<Notice | null>(initial.notice);
  const [phase, setPhase] = useState<HostPhase>(
    ECOPUNK_PACKAGE_AVAILABLE ? 'probing' : 'missing'
  );
  const [detail, setDetail] = useState(
    ECOPUNK_PACKAGE_AVAILABLE
      ? 'checking runtime package…'
      : 'Ecopunk runtime assets are not staged'
  );
  const [iframeSrc, setIframeSrc] = useState<string | null>(null);
  const [activeScene, setActiveScene] = useState<string | null>(null);
  const [boots, setBoots] = useState(0);

  // Per-session runtime state, read from message handlers without re-subscribing.
  const launchRef = useRef(launch);
  launchRef.current = launch;
  const locationRef = useRef(location);
  locationRef.current = location;
  const confirmedRef = useRef<string | null>(null);
  const desiredRef = useRef<string | null>(null);
  const outstandingRef = useRef<{ requestId: string; sceneId: string } | null>(
    null
  );
  const selectableRef = useRef<string[]>([]);
  const requestSeq = useRef(0);

  const postToRuntime = useCallback((msg: Record<string, unknown>) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      {
        source: 'ecopunk-host',
        protocol: 1,
        session: launchRef.current.session,
        ...msg,
      },
      runtimeOrigin()
    );
  }, []);

  /** Write ?scene= for this app's own route only; no-op when unchanged or another window owns the URL. */
  const writeSceneToUrl = useCallback(
    (scene: string, replace: boolean) => {
      const loc = locationRef.current;
      if (!isOwnRoute(loc.pathname)) return;
      const search = withScene(loc.search, scene);
      if (search === loc.search) return;
      navigationUrlSyncRef.current = true;
      navigate(`${loc.pathname}${search}${loc.hash}`, { replace });
    },
    [navigate]
  );

  /** Ask the runtime for a scene; held until the runtime is ready. Latest target wins. */
  const requestScene = useCallback(
    (scene: string) => {
      desiredRef.current = scene;
      const confirmed = confirmedRef.current;
      if (confirmed === null) return; // dispatched on the launch confirmation
      if (outstandingRef.current?.sceneId === scene) return;
      if (scene === confirmed && !outstandingRef.current) return;
      if (!selectableRef.current.includes(scene)) return;
      requestSeq.current += 1;
      const requestId = `q${requestSeq.current}`;
      outstandingRef.current = { requestId, sceneId: scene };
      postToRuntime({ type: 'select-scene', requestId, sceneId: scene });
    },
    [postToRuntime]
  );

  const relaunch = useCallback((mode: EcopunkLaunchMode, scene: string) => {
    setLaunch((prev) => ({
      session: newSession(),
      mode,
      scene,
      attempt: prev.attempt + 1,
    }));
  }, []);

  const retry = useCallback(() => {
    const l = launchRef.current;
    relaunch(l.mode, desiredRef.current ?? confirmedRef.current ?? l.scene);
  }, [relaunch]);

  // One session: listener first, then probe, then src. The boot timeout is armed once per session.
  useEffect(() => {
    if (!ECOPUNK_PACKAGE_AVAILABLE || !ECOPUNK_PACKAGE_BASE) {
      setPhase('missing');
      setDetail(
        'Run: npx nx run portfolio-os-site:stage-ecopunk (set ECOPUNK_PACKAGE_SRC if needed)'
      );
      return;
    }

    let disposed = false;
    const session = launch.session;
    const launchedAt = performance.now();
    let lastStage = 'probing';
    let failed = false;
    confirmedRef.current = null;
    outstandingRef.current = null;
    selectableRef.current = [];
    desiredRef.current = launch.scene;
    setActiveScene(null);
    setPhase('probing');
    setDetail('probing index.html…');

    const bootTimer = window.setTimeout(() => {
      if (disposed || confirmedRef.current !== null || failed) return;
      failed = true;
      setPhase('error');
      setDetail(
        `timed out after ${BOOT_TIMEOUT_MS / 1000}s (last stage: ${lastStage})`
      );
    }, BOOT_TIMEOUT_MS);

    const onSceneChanged = (data: RuntimeMessage) => {
      const sceneId = data.sceneId;
      if (!sceneId) return;
      const outstanding = outstandingRef.current;
      const correlated =
        !!data.requestId && outstanding?.requestId === data.requestId;
      if (correlated) outstandingRef.current = null;
      const firstConfirmation = confirmedRef.current === null;
      confirmedRef.current = sceneId;
      setActiveScene(sceneId);

      if (data.cause === 'user' || data.cause === 'rotation') {
        desiredRef.current = sceneId;
        writeSceneToUrl(sceneId, data.cause === 'rotation');
      } else if (firstConfirmation) {
        clearTimeout(bootTimer);
        setPhase('ready');
        setDetail(`ready @ ${(performance.now() - launchedAt).toFixed(0)}ms`);
        iframeRef.current?.contentWindow?.focus();
        const desired = desiredRef.current;
        if (desired && desired !== sceneId) requestScene(desired);
        else writeSceneToUrl(sceneId, true);
      }
      // A correlated host confirmation already matches the URL that asked for it.
    };

    const onCommandError = (data: RuntimeMessage) => {
      const outstanding = outstandingRef.current;
      if (!data.requestId || outstanding?.requestId !== data.requestId) return; // stale or superseded
      outstandingRef.current = null;
      // Superseded by a newer target (host, HUD or keyboard): that change reports itself.
      if (data.code === 'SUPERSEDED') return;
      const confirmed = confirmedRef.current;
      desiredRef.current = confirmed;
      setNotice({
        kind: 'rejected',
        scene: data.sceneId || outstanding.sceneId,
        code: data.code || 'REJECTED',
      });
      if (confirmed) writeSceneToUrl(confirmed, true);
    };

    const onMessage = (ev: MessageEvent) => {
      if (disposed) return;
      if (ev.origin !== runtimeOrigin()) return;
      if (ev.source !== iframeRef.current?.contentWindow) return;
      const data = ev.data as RuntimeMessage | null;
      if (
        !data ||
        data.source !== 'ecopunk-runtime' ||
        data.session !== session
      )
        return;
      // After a fatal error only Retry starts anything; later loader chatter must not hide the cause.
      if (failed && data.type !== 'error') return;

      switch (data.type) {
        case 'status':
          if (data.text) {
            lastStage = data.text.slice(0, 120);
            if (confirmedRef.current === null) setDetail(lastStage);
          }
          return;
        case 'runtime-initialized':
          lastStage = 'runtime-initialized';
          setPhase((p) => (p === 'ready' ? p : 'runtime-initialized'));
          setDetail(
            `runtime-initialized @ ${(performance.now() - launchedAt).toFixed(
              0
            )}ms`
          );
          return;
        case 'capabilities':
          selectableRef.current = data.selectionAvailable
            ? (data.scenes ?? [])
                .map((s) => s.id)
                .filter((id) => SUPPORTED.includes(id))
            : [];
          return;
        case 'scene-changed':
          onSceneChanged(data);
          return;
        case 'command-error':
          onCommandError(data);
          return;
        case 'error':
          clearTimeout(bootTimer);
          if (failed) return; // keep the first cause
          failed = true;
          lastStage = data.code || data.stage || 'error';
          setPhase('error');
          setDetail(
            [data.code, data.stage, data.message || data.text]
              .filter(Boolean)
              .join(' · ')
              .slice(0, 280)
          );
          return;
        default:
          return;
      }
    };

    window.addEventListener('message', onMessage);

    void (async () => {
      try {
        const res = await fetch(`${ECOPUNK_PACKAGE_BASE}/index.html?probe=1`, {
          cache: 'no-store',
          headers: { Accept: 'text/html' },
        });
        if (disposed) return;
        const body = await res.text();
        if (disposed) return;
        // SPA fallback returns the site shell instead of the OF document.
        const looksLikeRuntime =
          res.ok &&
          body.includes('id="canvas"') &&
          body.includes('app.js') &&
          body.includes('index.js');
        if (!looksLikeRuntime) {
          clearTimeout(bootTimer);
          setPhase('error');
          setDetail(
            res.ok
              ? 'SPA fallback or unexpected HTML for runtime index.html — not downloading Wasm'
              : `runtime HTML missing (HTTP ${res.status})`
          );
          return;
        }
        lastStage = 'loading';
        setPhase('loading');
        setDetail('loading experience_runtime…');
        setBoots((n) => n + 1);
        setIframeSrc(buildLaunchUrl(launch));
      } catch (err) {
        if (disposed) return;
        clearTimeout(bootTimer);
        setPhase('error');
        setDetail(
          err instanceof Error ? err.message : 'failed to probe runtime HTML'
        );
      }
    })();

    return () => {
      disposed = true;
      clearTimeout(bootTimer);
      window.removeEventListener('message', onMessage);
      setIframeSrc(null);
    };
    // The session (launch) is the only identity; the callbacks are stable and state is read through refs.
  }, [launch, requestScene, writeSceneToUrl]);

  // URL → desired scene. Never pushes history; normalization and rejection use replace.
  useEffect(() => {
    if (!isOwnRoute(location.pathname)) return;
    const q = parseEcopunkQuery(location.search, SUPPORTED);
    const current = launchRef.current;

    if (q.mode !== current.mode) {
      // Mode boundary: one controlled relaunch inside the same window.
      relaunch(
        q.mode,
        q.sceneValid && q.scene
          ? q.scene
          : confirmedRef.current ?? current.scene
      );
      return;
    }
    if (q.scene === null) {
      if (confirmedRef.current) writeSceneToUrl(confirmedRef.current, true);
      return;
    }
    if (!q.sceneValid) {
      setNotice({ kind: 'invalid', requested: q.scene });
      const keep = confirmedRef.current ?? desiredRef.current;
      if (keep) writeSceneToUrl(keep, true);
      return;
    }
    if (current.mode === 'standalone') {
      if (q.scene !== current.scene) relaunch('standalone', q.scene);
      return;
    }
    requestScene(q.scene);
  }, [
    location.pathname,
    location.search,
    relaunch,
    requestScene,
    writeSceneToUrl,
  ]);

  const showOverlay = phase !== 'ready';
  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 320,
        background: '#050807',
        overflow: 'hidden',
      }}
      data-testid="ecopunk-runtime-host"
      data-digest={ECOPUNK_PACKAGE_DIGEST || 'unstaged'}
      data-phase={phase}
      data-session={launch.session}
      data-mode={launch.mode}
      data-active-scene={activeScene ?? ''}
      data-boots={boots}
    >
      {iframeSrc && (
        <iframe
          key={launch.session}
          ref={iframeRef}
          title="Ecopunk Video Collage"
          src={iframeSrc}
          allow="autoplay; fullscreen; cross-origin-isolated"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            border: 0,
            background: '#000',
            opacity: phase === 'ready' ? 1 : 0,
            pointerEvents: phase === 'ready' ? 'auto' : 'none',
          }}
        />
      )}

      {showOverlay && (
        <Stack
          alignItems="center"
          justifyContent="center"
          spacing={1.5}
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 2,
            bgcolor: 'rgba(5,8,7,0.82)',
            color: theme.palette.common.white,
            px: 2,
            pointerEvents:
              phase === 'error' || phase === 'missing' ? 'auto' : 'none',
          }}
        >
          {(phase === 'probing' ||
            phase === 'loading' ||
            phase === 'runtime-initialized') && <CircularProgress size={36} />}
          <Typography
            variant="body2"
            sx={{ fontFamily: 'monospace', textAlign: 'center' }}
          >
            {phase === 'error' || phase === 'missing'
              ? `ERROR: ${detail}`
              : detail}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              opacity: 0.7,
              fontFamily: 'monospace',
              textAlign: 'center',
              maxWidth: 520,
            }}
          >
            scene={launch.scene} mode={launch.mode} digest=
            {ECOPUNK_PACKAGE_DIGEST || '—'} wasm=
            {(ECOPUNK_PACKAGE_WASM_SHA256 || '').slice(0, 12) || '—'}
          </Typography>
          {phase === 'error' && (
            <Button
              size="small"
              variant="contained"
              color="success"
              onClick={retry}
            >
              Retry
            </Button>
          )}
        </Stack>
      )}

      {notice && (
        <Stack
          role="alert"
          direction="row"
          spacing={1}
          alignItems="center"
          flexWrap="wrap"
          sx={{
            position: 'absolute',
            top: 8,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 4,
            px: 1.5,
            py: 1,
            maxWidth: 'calc(100% - 16px)',
            bgcolor: 'rgba(10,14,12,0.94)',
            border: '1px solid rgba(159,239,176,0.45)',
            color: '#d8f5de',
            fontFamily: 'monospace',
          }}
          data-testid="ecopunk-notice"
        >
          <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
            {notice.kind === 'invalid'
              ? `"${notice.requested}" is not a scene in this build.`
              : `Could not switch to ${sceneTitle(notice.scene)} (${
                  notice.code
                }).`}{' '}
            Showing {sceneTitle(confirmedRef.current ?? launch.scene)}. Open:
          </Typography>
          {ECOPUNK_SCENES.map((s) => (
            <Button
              key={s.id}
              size="small"
              variant="outlined"
              color="success"
              sx={{ py: 0, minWidth: 0, fontSize: 11 }}
              onClick={() => {
                setNotice(null);
                navigate(ecopunkSceneUrl(s.id, launch.mode));
              }}
            >
              {s.title}
            </Button>
          ))}
          <Button
            size="small"
            color="inherit"
            sx={{ py: 0, minWidth: 0 }}
            onClick={() => setNotice(null)}
          >
            ✕
          </Button>
        </Stack>
      )}
    </Box>
  );
}

export default EcopunkRuntimeHost;
