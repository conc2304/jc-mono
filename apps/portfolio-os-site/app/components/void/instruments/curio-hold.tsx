import { useEffect, useRef, useState } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';

import { CURIOS, CURIO_ORDER } from '../engine/content';
import { VOID } from '../palette';
import { CurioStage } from './curio-models';

import type { CurioId, CurioModel, GameState } from '../engine/types';

/** Flat stand-ins for the 3D models when WebGL is unavailable. */
const GLYPHS: Record<CurioModel, string> = {
  prism: 'M12 2 L18 12 L12 22 L6 12 Z',
  compass: 'M12 3 A9 9 0 1 1 11.99 3 Z M12 6 L14 12 L12 18 L10 12 Z',
  gear: 'M12 4 L14 6 L17 5 L18 8 L20 10 L19 13 L20 16 L17 17 L15 20 L12 19 L9 20 L7 17 L4 16 L5 13 L4 10 L6 8 L7 5 L10 6 Z',
  seed: 'M12 3 C17 8 17 16 12 21 C7 16 7 8 12 3 Z',
  cassette:
    'M3 6 H21 V18 H3 Z M7 13 A1.5 1.5 0 1 0 7.01 13 Z M17 13 A1.5 1.5 0 1 0 17.01 13 Z',
};

export const CurioHold = ({
  state,
  reducedMotion,
}: {
  state: GameState;
  reducedMotion: boolean;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const slotRefs = useRef<Partial<Record<CurioId, HTMLElement | null>>>({});
  const stageRef = useRef<CurioStage | null>(null);
  const [webgl, setWebgl] = useState(true);
  const found = CURIO_ORDER.filter((id) => state.curios.includes(id));
  const foundKey = found.join(',');
  const [selected, setSelected] = useState<CurioId | null>(
    found[found.length - 1] ?? null
  );

  useEffect(() => {
    setSelected(found[found.length - 1] ?? null);
  }, [foundKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !found.length) return;
    const stage = stageRef.current ?? CurioStage.create(canvas, reducedMotion);
    if (!stage) {
      setWebgl(false);
      return;
    }
    stageRef.current = stage;
    stage.setSlots(
      found.flatMap((id) =>
        slotRefs.current[id]
          ? [{ id, element: slotRefs.current[id] as HTMLElement }]
          : []
      )
    );
  }, [foundKey, reducedMotion]);

  useEffect(
    () => () => {
      stageRef.current?.dispose();
      stageRef.current = null;
    },
    []
  );

  const detail = selected ? CURIOS[selected] : null;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
      <Typography
        variant="overline"
        sx={{ color: VOID.dim, letterSpacing: '0.2em', lineHeight: 1.2 }}
      >
        {found.length} / {CURIO_ORDER.length} curios
      </Typography>
      <Box sx={{ position: 'relative' }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
            gap: 0.75,
          }}
        >
          {CURIO_ORDER.map((id) => {
            const has = state.curios.includes(id);
            const def = CURIOS[id];
            return (
              <ButtonBase
                key={id}
                ref={(el: HTMLElement | null) => {
                  slotRefs.current[id] = el;
                }}
                aria-label={has ? def.name : 'Uncharted'}
                aria-pressed={selected === id}
                onClick={() => setSelected(has ? id : null)}
                sx={{
                  aspectRatio: '1',
                  border: `1px solid ${
                    selected === id
                      ? VOID.accent
                      : has
                      ? VOID.edge
                      : 'rgba(150,185,255,0.18)'
                  }`,
                  borderStyle: has ? 'solid' : 'dashed',
                  background: has ? 'rgba(127,227,255,0.04)' : 'transparent',
                  color: VOID.dim,
                  fontSize: '0.9rem',
                  '&.Mui-focusVisible': { outline: `2px solid ${VOID.accent}` },
                }}
              >
                {!has && '·'}
                {has && !webgl && (
                  <Box
                    component="svg"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    sx={{ width: '60%', height: '60%' }}
                  >
                    <path
                      d={GLYPHS[def.model]}
                      fill={def.color}
                      fillRule="evenodd"
                    />
                  </Box>
                )}
              </ButtonBase>
            );
          })}
        </Box>
        {webgl && (
          <Box
            component="canvas"
            ref={canvasRef}
            aria-hidden="true"
            sx={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            }}
          />
        )}
      </Box>
      <Box role="status" sx={{ minHeight: '3.6em' }}>
        {detail ? (
          <>
            <Typography
              variant="body2"
              sx={{
                color: detail.color,
                fontSize: '0.85rem',
                letterSpacing: '0.04em',
              }}
            >
              {detail.name}
            </Typography>
            <Typography
              variant="body2"
              sx={{ color: VOID.dim, fontSize: '0.8rem' }}
            >
              {detail.lore}
            </Typography>
          </>
        ) : (
          <Typography
            variant="body2"
            sx={{ color: VOID.dim, fontSize: '0.8rem' }}
          >
            {found.length
              ? 'Uncharted. Something is still out there.'
              : 'Your hold is empty. The dark keeps its secrets for the curious.'}
          </Typography>
        )}
      </Box>
    </Box>
  );
};
