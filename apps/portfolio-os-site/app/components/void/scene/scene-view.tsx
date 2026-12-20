import { useEffect, useRef, useState } from 'react';
import { Box, Typography } from '@mui/material';

import { SYSTEMS } from '../engine/content';
import { VOID } from '../palette';
import { VoidScene, pickQuality } from './void-scene';

import type { GameEvent, SystemId } from '../engine/types';

interface SceneViewProps {
  system: SystemId;
  pulsarEpoch: number;
  reducedMotion: boolean;
  /** False while the boot overlay covers the scene; flipping to true warps in. */
  entered: boolean;
  subscribe: (listener: (event: GameEvent) => void) => () => void;
}

/** Full-bleed 3D viewport; falls back to a painted backdrop when WebGL is unavailable or lost. */
export const SceneView = ({
  system,
  pulsarEpoch,
  reducedMotion,
  entered,
  subscribe,
}: SceneViewProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<VoidScene | null>(null);
  const epochRef = useRef(pulsarEpoch);
  const systemRef = useRef(system);
  const enteredRef = useRef(entered);
  const [failed, setFailed] = useState(false);
  epochRef.current = pulsarEpoch;
  systemRef.current = system;
  enteredRef.current = entered;

  useEffect(() => {
    if (entered) sceneRef.current?.enter();
  }, [entered]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || failed) return;
    const scene = VoidScene.create(canvas, {
      quality: pickQuality(),
      reducedMotion,
      pulsarEpoch: () => epochRef.current,
      onContextLost: () => setFailed(true),
    });
    if (!scene) {
      setFailed(true);
      return;
    }
    scene.showSystem(systemRef.current);
    if (!enteredRef.current) scene.holdForEntry();
    sceneRef.current = scene;
    const unsubscribe = subscribe((event) => scene.play(event));
    return () => {
      unsubscribe();
      sceneRef.current = null;
      scene.dispose();
    };
  }, [subscribe, reducedMotion, failed]);

  const { starColor, nebulaColor } = SYSTEMS[system];

  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        background: '#03040a',
      }}
    >
      {failed ? (
        <Box
          role="img"
          aria-label={`Painted view of ${SYSTEMS[system].name}`}
          sx={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(circle at 30% 35%, ${starColor} 0, transparent 9%), radial-gradient(ellipse at 60% 45%, ${nebulaColor}55 0, transparent 55%), #03040a`,
            transition: 'background 1s',
          }}
        >
          <Typography
            variant="body2"
            sx={{
              position: 'absolute',
              top: 'clamp(72px, 10vh, 96px)',
              left: 'clamp(8px, 1.2vw, 16px)',
              maxWidth: 420,
              color: VOID.dim,
            }}
          >
            3D view unavailable on this device. The voyage still works through
            the console and instruments.
          </Typography>
        </Box>
      ) : (
        <Box
          component="canvas"
          ref={canvasRef}
          aria-hidden="true"
          sx={{ display: 'block', width: '100%', height: '100%' }}
        />
      )}
    </Box>
  );
};
