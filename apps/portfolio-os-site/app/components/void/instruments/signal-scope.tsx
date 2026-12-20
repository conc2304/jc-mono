import { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { line, scaleLinear, select } from 'd3';

import { FRAGMENT_ORDER, SYSTEMS } from '../engine/content';
import {
  LOCK_CLARITY,
  QUIET_WINDOW,
  chordError,
  clarity,
  clarityLabel,
  isQuiet,
  pulsarPhase,
  sampleSignal,
  sampleTuning,
} from '../engine/signal';
import { activeSignal } from '../engine/step';
import { VOID } from '../palette';

import type { GameState } from '../engine/types';

const W = 320;
const H = 140;
const SAMPLES = 160;
const xs = Array.from({ length: SAMPLES }, (_, i) => i / (SAMPLES - 1));
const x = scaleLinear().domain([0, 1]).range([0, W]);
const pct = (v: number) => `${Math.round(v * 100)}%`;

const harmonicsOf = (id: (typeof FRAGMENT_ORDER)[number]) =>
  SYSTEMS[id].fragment?.signal.harmonics ?? [1];

/** Plain-language reading of the scope, shown under it and read by screen readers. */
export const scopeSummary = (state: GameState) => {
  if (state.system === 'choir') {
    const notes = FRAGMENT_ORDER.map((f) => state.chord[f]);
    return `Focus: ${SYSTEMS[state.focus].name} at ${state.chord[
      state.focus
    ].toFixed(1)}. Chord error ${pct(chordError(notes))}; under 2% to sing.`;
  }
  const signal = activeSignal(state);
  if (signal) {
    const value = clarity(state.tuning, signal, state.filters);
    const filters = state.filters.length
      ? ` Filtering ${state.filters.join(', ')}.`
      : '';
    return `Clarity ${pct(value)}, tuning ${state.tuning.toFixed(
      1
    )}, ${clarityLabel(value)}.${filters}`;
  }
  if (state.system === 'orrery')
    return 'Pulsar beat: jump inside the shaded quiet window.';
  return 'No fragment on the scope. Scan to find one.';
};

export const SignalScope = ({
  state,
  reducedMotion,
}: {
  state: GameState;
  reducedMotion: boolean;
}) => {
  const waveRef = useRef<SVGGElement>(null);
  const cursorRef = useRef<SVGRectElement>(null);
  const beatLabelRef = useRef<SVGTextElement>(null);
  const atChoir = state.system === 'choir';
  const showBeat = state.system === 'orrery';
  const signal = activeSignal(state);

  useEffect(() => {
    const group = waveRef.current;
    if (!group) return;
    const root = select(group);
    root.selectAll('*').remove();

    const lanes = atChoir ? FRAGMENT_ORDER.length : 1;
    const laneHeight = H / lanes;
    const y = (lane: number) =>
      scaleLinear()
        .domain([-1.4, 1.4])
        .range([laneHeight * (lane + 1) - 4, laneHeight * lane + 4]);
    const path = (stroke: string, width: number, opacity = 1) =>
      root
        .append('path')
        .attr('fill', 'none')
        .attr('stroke', stroke)
        .attr('stroke-width', width)
        .attr('opacity', opacity)
        .attr('stroke-linejoin', 'round');

    type Wave = {
      el: ReturnType<typeof path>;
      sample: (px: number, t: number, i: number, frame: number) => number;
      lane: number;
    };
    const waves: Wave[] = [];
    if (atChoir) {
      FRAGMENT_ORDER.forEach((f, lane) => {
        const focused = f === state.focus;
        waves.push({
          el: path(VOID.frag[f], focused ? 2.2 : 1.2, focused ? 1 : 0.55),
          sample: (px, t) =>
            sampleTuning(state.chord[f], harmonicsOf(f), px, t),
          lane,
        });
      });
    } else if (signal) {
      waves.push({
        el: path(VOID.signal, 1.4, 0.9),
        sample: (px, t, i, frame) =>
          sampleSignal(signal, state.filters, px, t, i, frame),
        lane: 0,
      });
      waves.push({
        el: path(VOID.accent, 2, 1),
        sample: (px, t) => sampleTuning(state.tuning, signal.harmonics, px, t),
        lane: 0,
      });
    } else {
      waves.push({
        el: path(VOID.dim, 1, 0.6),
        sample: (_px, _t, i, frame) => noiseLine(i, frame),
        lane: 0,
      });
    }

    let raf = 0;
    let frame = 0;
    const draw = (ms: number) => {
      const t = reducedMotion ? 0 : ms / 1000;
      const jitterFrame = reducedMotion ? 0 : Math.floor(frame / 3);
      for (const wave of waves) {
        const yScale = y(wave.lane);
        const generator = line<number>()
          .x((px) => x(px))
          .y((px, i) => yScale(wave.sample(px, t, i, jitterFrame)));
        wave.el.attr('d', generator(xs));
      }
      if (showBeat && cursorRef.current && beatLabelRef.current) {
        const now = performance.now();
        cursorRef.current.setAttribute(
          'x',
          String(pulsarPhase(now, state.pulsarEpoch) * W - 1)
        );
        const quiet = isQuiet(now, state.pulsarEpoch);
        beatLabelRef.current.textContent = quiet ? 'QUIET' : 'PULSE';
        beatLabelRef.current.setAttribute(
          'fill',
          quiet ? VOID.accent : VOID.warm
        );
      }
      frame++;
      if (!reducedMotion || showBeat) raf = requestAnimationFrame(draw);
    };
    draw(performance.now());
    return () => cancelAnimationFrame(raf);
  }, [
    atChoir,
    showBeat,
    signal,
    state.filters,
    state.tuning,
    state.chord,
    state.focus,
    state.pulsarEpoch,
    reducedMotion,
  ]);

  const meter = atChoir
    ? Math.max(
        0,
        1 - chordError(FRAGMENT_ORDER.map((f) => state.chord[f])) / 0.25
      )
    : signal
    ? clarity(state.tuning, signal, state.filters)
    : 0;
  const ready = atChoir ? meter >= 1 - 0.02 / 0.25 : meter >= LOCK_CLARITY;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Box
        component="svg"
        viewBox={`0 0 ${W} ${H + (showBeat ? 30 : 0)}`}
        aria-hidden="true"
        sx={{ width: '100%', height: 'auto', display: 'block' }}
      >
        <g stroke={VOID.edge} strokeOpacity={0.25}>
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1={0} x2={W} y1={H * f} y2={H * f} />
          ))}
        </g>
        <g ref={waveRef} />
        {showBeat && (
          <g transform={`translate(0 ${H + 8})`}>
            <rect width={W} height={14} fill="rgba(255,179,138,0.12)" />
            <rect
              x={QUIET_WINDOW[0] * W}
              width={(QUIET_WINDOW[1] - QUIET_WINDOW[0]) * W}
              height={14}
              fill="rgba(127,227,255,0.28)"
            />
            <rect ref={cursorRef} width={2} height={14} fill={VOID.ink} />
            <text
              ref={beatLabelRef}
              x={W - 4}
              y={-2}
              textAnchor="end"
              fontSize={9}
              letterSpacing="0.12em"
              fill={VOID.warm}
            >
              PULSE
            </text>
          </g>
        )}
      </Box>
      <Box
        sx={{ height: 6, background: 'rgba(150,185,255,0.15)' }}
        aria-hidden="true"
      >
        <Box
          sx={{
            height: '100%',
            width: pct(meter),
            background: ready ? VOID.accent : VOID.signal,
            boxShadow: ready ? `0 0 12px ${VOID.accent}` : 'none',
            transition: 'width 300ms ease-out, background-color 300ms',
          }}
        />
      </Box>
      <Typography
        role="status"
        variant="body2"
        sx={{ color: VOID.dim, fontSize: '0.8rem', minHeight: '2.4em' }}
      >
        {scopeSummary(state)}
      </Typography>
    </Box>
  );
};

const noiseLine = (i: number, frame: number) => {
  const v = Math.sin(i * 12.9898 + frame * 78.233) * 43758.5453;
  return ((v - Math.floor(v)) * 2 - 1) * 0.12;
};
