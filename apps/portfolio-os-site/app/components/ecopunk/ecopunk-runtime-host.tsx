import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';

import {
  ECOPUNK_DEFAULT_MODE,
  ECOPUNK_DEFAULT_SKIN,
  type EcopunkSceneId,
} from '../../ecopunk/scenes';
import {
  ECOPUNK_PACKAGE_AVAILABLE,
  ECOPUNK_PACKAGE_BASE,
  ECOPUNK_PACKAGE_DIGEST,
  ECOPUNK_PACKAGE_WASM_SHA256,
} from '../../ecopunk/staged-package';

type HostPhase =
  | 'probing'
  | 'loading'
  | 'runtime-initialized'
  | 'ready'
  | 'moving-media'
  | 'error'
  | 'missing';

type RuntimeEnvelope = {
  source?: string;
  type?: string;
  trigger?: string;
  text?: string;
  code?: string;
  stage?: string;
  message?: string;
  launch?: {
    mode?: string;
    scene?: string;
    skin?: string;
    media?: string;
  };
};

type TimingMarks = {
  launchedAt: number;
  runtimeInitializedMs: number | null;
  readyMs: number | null;
  movingMediaMs: number | null;
};

const READY_TIMEOUT_MS = 90_000;

function buildLaunchUrl(sceneId: EcopunkSceneId, attempt: number): string {
  const params = new URLSearchParams({
    mode: ECOPUNK_DEFAULT_MODE,
    scene: sceneId,
    skin: ECOPUNK_DEFAULT_SKIN,
    embed: '1',
    // Cache-bust retries; package digest already versions the directory.
    _r: String(attempt),
  });
  return `${ECOPUNK_PACKAGE_BASE}/index.html?${params.toString()}`;
}

function resolveRuntimeOrigin(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin;
}

/**
 * Shared DesktopOS host for the production experience_runtime package.
 * One component, parameterized by registered OF scene ID. React owns window
 * chrome / loading UI; OF owns HUD, input, pinning, effects, and media.
 */
export function EcopunkRuntimeHost({ sceneId }: { sceneId: EcopunkSceneId }) {
  const theme = useTheme();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const generationRef = useRef(0);
  const lastStageRef = useRef('idle');
  const failSafeRef = useRef<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<HostPhase>(
    ECOPUNK_PACKAGE_AVAILABLE ? 'probing' : 'missing'
  );
  const [detail, setDetail] = useState(
    ECOPUNK_PACKAGE_AVAILABLE
      ? 'checking runtime package…'
      : 'Ecopunk runtime assets are not staged'
  );
  const [timings, setTimings] = useState<TimingMarks>({
    launchedAt: 0,
    runtimeInitializedMs: null,
    readyMs: null,
    movingMediaMs: null,
  });
  const [iframeSrc, setIframeSrc] = useState<string | null>(null);
  const [showCanvas, setShowCanvas] = useState(false);

  const expectedLaunch = useMemo(
    () => ({
      mode: ECOPUNK_DEFAULT_MODE,
      scene: sceneId,
      skin: ECOPUNK_DEFAULT_SKIN,
    }),
    [sceneId]
  );

  const clearFailSafe = useCallback(() => {
    if (failSafeRef.current != null) {
      window.clearTimeout(failSafeRef.current);
      failSafeRef.current = null;
    }
  }, []);

  const armFailSafe = useCallback(
    (generation: number) => {
      clearFailSafe();
      failSafeRef.current = window.setTimeout(() => {
        if (generationRef.current !== generation) return;
        setPhase((p) => {
          if (
            p === 'ready' ||
            p === 'moving-media' ||
            p === 'error' ||
            p === 'missing'
          ) {
            return p;
          }
          setDetail(
            `timed out after ${READY_TIMEOUT_MS / 1000}s (last stage: ${
              lastStageRef.current
            })`
          );
          return 'error';
        });
      }, READY_TIMEOUT_MS);
    },
    [clearFailSafe]
  );

  const teardownIframe = useCallback(() => {
    const iframe = iframeRef.current;
    if (iframe) {
      try {
        iframe.src = 'about:blank';
      } catch {
        /* ignore */
      }
    }
  }, []);

  const retry = useCallback(() => {
    clearFailSafe();
    teardownIframe();
    setShowCanvas(false);
    setIframeSrc(null);
    setAttempt((n) => n + 1);
  }, [clearFailSafe, teardownIframe]);

  // Probe HTML once per attempt, then navigate. Listener is attached before src.
  useEffect(() => {
    if (!ECOPUNK_PACKAGE_AVAILABLE || !ECOPUNK_PACKAGE_BASE) {
      setPhase('missing');
      setDetail(
        'Run: npx nx run portfolio-os-site:stage-ecopunk (set ECOPUNK_PACKAGE_SRC if needed)'
      );
      return;
    }

    let cancelled = false;
    const generation = ++generationRef.current;
    const origin = resolveRuntimeOrigin();
    const launchUrl = buildLaunchUrl(sceneId, attempt);
    const launchedAt = performance.now();
    lastStageRef.current = 'probing';
    setPhase('probing');
    setDetail('probing index.html…');
    setTimings({
      launchedAt,
      runtimeInitializedMs: null,
      readyMs: null,
      movingMediaMs: null,
    });
    setShowCanvas(false);

    const matchesLaunch = (data: RuntimeEnvelope) => {
      const launch = data.launch;
      if (!launch) return false;
      if (launch.scene && launch.scene !== expectedLaunch.scene) return false;
      if (launch.mode && launch.mode !== expectedLaunch.mode) return false;
      return true;
    };

    const onMessage = (ev: MessageEvent) => {
      if (generationRef.current !== generation) return;
      if (ev.origin !== origin) return;
      if (ev.source !== iframeRef.current?.contentWindow) return;
      const data = ev.data as RuntimeEnvelope | null;
      if (!data || data.source !== 'ecopunk-runtime') return;
      if (!matchesLaunch(data)) return;

      if (data.type === 'status') {
        const text = data.text || '';
        if (text) {
          lastStageRef.current = text.slice(0, 120);
          setDetail(lastStageRef.current);
        }
        return;
      }

      if (data.type === 'runtime-initialized') {
        const ms = performance.now() - launchedAt;
        lastStageRef.current = 'runtime-initialized';
        setTimings((t) => ({
          ...t,
          runtimeInitializedMs: Math.round(ms * 10) / 10,
        }));
        setPhase('runtime-initialized');
        setDetail(`runtime-initialized @ ${ms.toFixed(0)}ms`);
        return;
      }

      if (data.type === 'ready') {
        const ms = performance.now() - launchedAt;
        lastStageRef.current = 'ready';
        clearFailSafe();
        setTimings((t) => ({ ...t, readyMs: Math.round(ms * 10) / 10 }));
        setPhase('ready');
        setShowCanvas(true);
        setDetail(
          `ready (${data.trigger ?? 'first-frame'}) @ ${ms.toFixed(0)}ms`
        );
        iframeRef.current?.contentWindow?.focus();
        return;
      }

      if (data.type === 'moving-media') {
        const ms = performance.now() - launchedAt;
        lastStageRef.current = 'moving-media';
        setTimings((t) => ({
          ...t,
          movingMediaMs: t.movingMediaMs ?? Math.round(ms * 10) / 10,
        }));
        setPhase((p) =>
          p === 'ready' || p === 'moving-media' ? 'moving-media' : p
        );
        setDetail((d) =>
          d.startsWith('moving-media')
            ? d
            : `moving-media @ ${ms.toFixed(0)}ms · ${d}`
        );
        return;
      }

      if (data.type === 'error') {
        clearFailSafe();
        lastStageRef.current = data.code || data.stage || 'error';
        setPhase('error');
        setDetail(
          [data.code, data.stage, data.message || data.text]
            .filter(Boolean)
            .join(' · ')
            .slice(0, 280)
        );
      }
    };

    // Attach listener BEFORE navigation so early status/errors are not missed.
    window.addEventListener('message', onMessage);

    const probeAndNavigate = async () => {
      try {
        const probeUrl = `${ECOPUNK_PACKAGE_BASE}/index.html?probe=1`;
        const res = await fetch(probeUrl, {
          method: 'GET',
          cache: 'no-store',
          headers: { Accept: 'text/html' },
        });
        if (cancelled || generationRef.current !== generation) return;
        if (!res.ok) {
          setPhase('error');
          setDetail(`runtime HTML missing (HTTP ${res.status})`);
          return;
        }
        const contentType = res.headers.get('content-type') || '';
        const body = await res.text();
        // SPA fallback often returns the site shell instead of the OF document.
        const looksLikeRuntime =
          body.includes('id="canvas"') &&
          body.includes('app.js') &&
          body.includes('index.js');
        if (!looksLikeRuntime || contentType.includes('application/json')) {
          setPhase('error');
          setDetail(
            'SPA fallback or unexpected HTML for runtime index.html — not downloading Wasm'
          );
          return;
        }
        lastStageRef.current = 'loading';
        setPhase('loading');
        setDetail('loading experience_runtime…');
        armFailSafe(generation);
        setIframeSrc(launchUrl);
      } catch (err) {
        if (cancelled || generationRef.current !== generation) return;
        setPhase('error');
        setDetail(
          err instanceof Error ? err.message : 'failed to probe runtime HTML'
        );
      }
    };

    void probeAndNavigate();

    return () => {
      cancelled = true;
      generationRef.current += 1;
      clearFailSafe();
      window.removeEventListener('message', onMessage);
      teardownIframe();
      setIframeSrc(null);
      setShowCanvas(false);
    };
  }, [
    attempt,
    armFailSafe,
    clearFailSafe,
    expectedLaunch.mode,
    expectedLaunch.scene,
    sceneId,
    teardownIframe,
  ]);

  const isolatedHint =
    typeof window !== 'undefined'
      ? `parentIsolated=${String(window.crossOriginIsolated)}`
      : '';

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
      data-scene={sceneId}
      data-digest={ECOPUNK_PACKAGE_DIGEST || 'unstaged'}
      data-phase={phase}
    >
      {iframeSrc && (
        <iframe
          ref={iframeRef}
          title={`Ecopunk ${sceneId}`}
          src={iframeSrc}
          allow="autoplay; fullscreen; cross-origin-isolated"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            border: 0,
            background: '#000',
            opacity: showCanvas ? 1 : 0,
            pointerEvents: showCanvas ? 'auto' : 'none',
          }}
        />
      )}

      {phase !== 'ready' && phase !== 'moving-media' && (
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
            scene={sceneId} digest={ECOPUNK_PACKAGE_DIGEST || '—'} wasm=
            {(ECOPUNK_PACKAGE_WASM_SHA256 || '').slice(0, 12) || '—'}{' '}
            {isolatedHint}
          </Typography>
          {(phase === 'error' || phase === 'missing') && (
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

      {(phase === 'ready' || phase === 'moving-media') && (
        <Typography
          variant="caption"
          sx={{
            position: 'absolute',
            left: 8,
            bottom: 8,
            zIndex: 3,
            px: 0.75,
            py: 0.25,
            bgcolor: 'rgba(0,0,0,0.45)',
            color: '#9fefb0',
            fontFamily: 'monospace',
            pointerEvents: 'none',
          }}
        >
          init {timings.runtimeInitializedMs ?? '—'}ms · ready{' '}
          {timings.readyMs ?? '—'}ms · media {timings.movingMediaMs ?? '—'}ms
        </Typography>
      )}
    </Box>
  );
}

export default EcopunkRuntimeHost;
