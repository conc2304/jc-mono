import {
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';

import { VOID } from '../palette';

import type { LogLine } from '../engine/types';

const MAX_CHIPS = 7;

const KIND_COLOR: Record<LogLine['kind'], string> = {
  input: VOID.dim,
  narration: VOID.ink,
  system: VOID.accent,
  error: VOID.warm,
};

/** Renders `code` spans in log text. */
const withCode = (text: string): ReactNode[] =>
  text.split(/(`[^`]+`)/g).map((part, i) =>
    part.startsWith('`') && part.endsWith('`') ? (
      <Box
        key={i}
        component="code"
        sx={{ fontFamily: 'inherit', color: VOID.signal }}
      >
        {part.slice(1, -1)}
      </Box>
    ) : (
      part
    )
  );

export interface TerminalProps {
  log: readonly LogLine[];
  chips: readonly string[];
  complete: (partial: string) => string[];
  onSubmit: (text: string) => void;
  inputRef?: Ref<HTMLInputElement>;
}

export const Terminal = ({
  log,
  chips,
  complete,
  onSubmit,
  inputRef,
}: TerminalProps) => {
  const [value, setValue] = useState('');
  const history = useRef<string[]>([]);
  const historyIndex = useRef(-1);
  const cycle = useRef<{
    base: string;
    matches: string[];
    index: number;
  } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [log]);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    history.current = [
      trimmed,
      ...history.current.filter((h) => h !== trimmed),
    ].slice(0, 50);
    historyIndex.current = -1;
    cycle.current = null;
    setValue('');
    onSubmit(trimmed);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Tab') {
      const state = cycle.current?.matches.includes(value)
        ? cycle.current
        : null;
      const matches = state ? state.matches : complete(value);
      if (!matches.length) return;
      event.preventDefault();
      const index = state ? (state.index + 1) % matches.length : 0;
      cycle.current = { base: state?.base ?? value, matches, index };
      setValue(matches[index]);
      return;
    }
    cycle.current = null;
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      const items = history.current;
      if (!items.length) return;
      event.preventDefault();
      const next = historyIndex.current + (event.key === 'ArrowUp' ? 1 : -1);
      historyIndex.current = Math.max(-1, Math.min(items.length - 1, next));
      setValue(historyIndex.current === -1 ? '' : items[historyIndex.current]);
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        height: '100%',
        gap: 1,
      }}
    >
      <Box
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-label="Ship log"
        sx={{
          flex: '1 1 auto',
          minHeight: 0,
          overflowY: 'auto',
          pr: 1,
          fontFamily: "'Exo 2', system-ui, sans-serif",
          fontSize: 'clamp(0.85rem, 1.6vh, 1rem)',
          lineHeight: 1.5,
          maskImage: 'linear-gradient(to bottom, transparent 0, black 28px)',
        }}
      >
        {log.map((line) => (
          <Box
            key={line.id}
            component="p"
            sx={{
              m: 0,
              mt: line.kind === 'input' ? 1.25 : 0.25,
              color: KIND_COLOR[line.kind],
            }}
          >
            {line.kind === 'input' ? `› ${line.text}` : withCode(line.text)}
          </Box>
        ))}
      </Box>

      <Box
        component="ul"
        aria-label="Suggested commands"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 0.75,
          m: 0,
          p: 0,
          listStyle: 'none',
        }}
      >
        {chips.slice(0, MAX_CHIPS).map((chip) => (
          <li key={chip}>
            <ButtonBase
              onClick={() => send(chip)}
              data-augmented-ui="tl-clip br-clip border"
              sx={{
                px: 1.25,
                py: 0.5,
                minHeight: 32,
                '--aug-tl': '6px',
                '--aug-br': '6px',
                '--aug-border-all': '1px',
                '--aug-border-bg': VOID.edge,
                color: VOID.accent,
                fontSize: '0.8rem',
                letterSpacing: '0.04em',
                transition: 'background-color 200ms',
                '&:hover, &.Mui-focusVisible': {
                  backgroundColor: 'rgba(127, 227, 255, 0.14)',
                },
                '&.Mui-focusVisible': {
                  outline: `2px solid ${VOID.accent}`,
                  outlineOffset: -4,
                },
              }}
            >
              {chip}
            </ButtonBase>
          </li>
        ))}
      </Box>

      <Box
        component="form"
        onSubmit={(event) => {
          event.preventDefault();
          send(value);
        }}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          borderTop: `1px solid ${VOID.edge}`,
          pt: 1,
        }}
      >
        <Typography
          component="span"
          aria-hidden="true"
          sx={{ color: VOID.accent, fontWeight: 700 }}
        >
          ›
        </Typography>
        <Box
          component="input"
          ref={inputRef}
          aria-label="Command"
          value={value}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            cycle.current = null;
            setValue(event.target.value);
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="type a command, Tab to complete"
          sx={{
            flex: 1,
            minWidth: 0,
            background: 'transparent',
            border: 0,
            outline: 0,
            color: VOID.ink,
            font: 'inherit',
            fontSize: '1rem',
            caretColor: VOID.accent,
            '&::placeholder': { color: VOID.dim, opacity: 0.7 },
          }}
        />
      </Box>
    </Box>
  );
};
