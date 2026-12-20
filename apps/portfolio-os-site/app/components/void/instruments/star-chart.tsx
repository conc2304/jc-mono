import { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { easeCubicOut, select } from 'd3';

import { CURIO_ORDER, SYSTEMS, SYSTEM_ORDER } from '../engine/content';
import { VOID } from '../palette';

import type { GameState, SystemId } from '../engine/types';

interface Edge {
  id: string;
  from: SystemId;
  to: SystemId;
  travelled: boolean;
}

const pos = (id: SystemId) => SYSTEMS[id].chart;

/** Systems reveal the next one in order, so a revealed system's source is its predecessor. */
const edgesFor = (state: GameState): Edge[] => {
  const travelled = new Set(state.jumps.map(([from, to]) => `${from}-${to}`));
  const edges: Edge[] = state.jumps.map(([from, to]) => ({
    id: `${from}-${to}`,
    from,
    to,
    travelled: true,
  }));
  SYSTEM_ORDER.forEach((id, i) => {
    if (i === 0 || !state.revealed.includes(id)) return;
    const from = SYSTEM_ORDER[i - 1];
    if (![...travelled].some((key) => key.endsWith(`-${id}`)))
      edges.push({ id: `${from}-${id}`, from, to: id, travelled: false });
  });
  return edges;
};

const REST_POS = [50, 82] as const;
const REST_GOLD = '#ffd84a';
const restFound = (state: GameState) =>
  CURIO_ORDER.every((id) => state.curios.includes(id));

export const chartSummary = (state: GameState) => {
  const charted = state.revealed.map((id) => SYSTEMS[id].name).join(', ');
  const rest = restFound(state) ? " The Cartographer's Rest is marked." : '';
  return state.phase === 'ended'
    ? `Chart complete: ${charted}.${rest}`
    : `Charted: ${charted}. You are in ${SYSTEMS[state.system].name}.${rest}`;
};

export const StarChart = ({
  state,
  reducedMotion,
}: {
  state: GameState;
  reducedMotion: boolean;
}) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const root = select(svg);
    const duration = reducedMotion ? 0 : 700;

    root
      .select<SVGGElement>('g.edges')
      .selectAll<SVGLineElement, Edge>('line')
      .data(edgesFor(state), (d) => d.id)
      .join((enter) =>
        enter
          .append('line')
          .attr('x1', (d) => pos(d.from)[0])
          .attr('y1', (d) => pos(d.from)[1])
          .attr('x2', (d) => pos(d.from)[0])
          .attr('y2', (d) => pos(d.from)[1])
      )
      .attr('stroke', (d) => (d.travelled ? VOID.accent : VOID.dim))
      .attr('stroke-width', (d) => (d.travelled ? 0.8 : 0.5))
      .attr('stroke-dasharray', (d) => (d.travelled ? null : '1.5 1.5'))
      .transition()
      .duration(duration)
      .ease(easeCubicOut)
      .attr('x2', (d) => pos(d.to)[0])
      .attr('y2', (d) => pos(d.to)[1]);

    const nodes = root
      .select<SVGGElement>('g.nodes')
      .selectAll<SVGGElement, SystemId>('g.node')
      .data(SYSTEM_ORDER, (d) => d)
      .join((enter) => {
        const g = enter
          .append('g')
          .attr('class', 'node')
          .attr('transform', (d) => `translate(${pos(d)[0]} ${pos(d)[1]})`);
        g.append('circle')
          .attr('class', 'halo')
          .attr('r', 4)
          .attr('fill', 'none');
        g.append('circle').attr('class', 'core');
        g.append('text')
          .attr('y', -5)
          .attr('text-anchor', 'middle')
          .attr('font-size', 3.4)
          .attr('letter-spacing', '0.06em');
        return g;
      });

    nodes
      .select('circle.core')
      .transition()
      .duration(duration)
      .attr('r', (d) => (state.revealed.includes(d) ? 1.8 : 0.9))
      .attr('fill', (d) =>
        state.revealed.includes(d) ? SYSTEMS[d].starColor : VOID.dim
      )
      .attr('opacity', (d) => (state.revealed.includes(d) ? 1 : 0.4));
    nodes
      .select('circle.halo')
      .attr('stroke', (d) => (d === state.system ? VOID.accent : 'transparent'))
      .attr('stroke-width', 0.5)
      .classed('current', (d) => d === state.system);
    nodes
      .select('text')
      .text((d) =>
        state.revealed.includes(d) ? SYSTEMS[d].name.toUpperCase() : '?'
      )
      .attr('fill', (d) => (state.revealed.includes(d) ? VOID.ink : VOID.dim));
  }, [state, reducedMotion]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Box
        component="svg"
        ref={svgRef}
        viewBox="0 0 100 90"
        aria-hidden="true"
        sx={{
          width: '100%',
          height: 'auto',
          display: 'block',
          '@keyframes chartPulse': {
            from: { r: 3, opacity: 1 },
            to: { r: 7, opacity: 0 },
          },
          '@keyframes restGlow': {
            '0%, 100%': { opacity: 1 },
            '50%': { opacity: 0.45 },
          },
          '@media (prefers-reduced-motion: no-preference)': {
            '& circle.current': {
              animation: 'chartPulse 1.8s ease-out infinite',
            },
            '& path.rest': { animation: 'restGlow 2.4s ease-in-out infinite' },
          },
        }}
      >
        <g className="edges" />
        <g className="nodes" />
        {restFound(state) && (
          <g
            data-testid="cartographers-rest"
            transform={`translate(${REST_POS[0]} ${REST_POS[1]})`}
          >
            <path
              d="M0 -2.4 L1.6 0 L0 2.4 L-1.6 0 Z"
              fill={REST_GOLD}
              className="rest"
            />
            <text
              y={-4}
              textAnchor="middle"
              fontSize={3}
              letterSpacing="0.06em"
              fill={REST_GOLD}
            >
              CARTOGRAPHER&apos;S REST
            </text>
          </g>
        )}
      </Box>
      <Typography
        role="status"
        variant="body2"
        sx={{ color: VOID.dim, fontSize: '0.8rem', minHeight: '2.4em' }}
      >
        {chartSummary(state)}
      </Typography>
    </Box>
  );
};
