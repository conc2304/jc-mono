import { useEffect, useRef } from 'react';
import { Box, Button, Typography } from '@mui/material';

import { formatSearchLocation } from './format-search-location';
import { highlightSearchText } from './highlight-search-text';
import { BaseFileSystemItem } from '../../../types';

import type { FileSystemSearchHit } from '../../../search/types';

type FileManagerSearchResultsProps = {
  query: string;
  hits: FileSystemSearchHit<BaseFileSystemItem>[];
  activeKey: string | null;
  listboxId: string;
  optionIdFor: (targetKey: string) => string;
  scopeLabel: string;
  compact: boolean;
  scoped: boolean;
  onActivate: (hit: FileSystemSearchHit<BaseFileSystemItem>) => void;
  onActiveChange: (targetKey: string) => void;
  onClear: () => void;
  onSearchAll: () => void;
};

export function FileManagerSearchResults({
  query,
  hits,
  activeKey,
  listboxId,
  optionIdFor,
  scopeLabel,
  compact,
  scoped,
  onActivate,
  onActiveChange,
  onClear,
  onSearchAll,
}: FileManagerSearchResultsProps) {
  const activeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [activeKey, hits]);

  const summary =
    hits.length === 1
      ? `1 result · ${scopeLabel}`
      : `${hits.length} results · ${scopeLabel}`;

  if (!hits.length) {
    return (
      <Box
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 1.5,
          p: 3,
        }}
      >
        <Typography variant="body2" color="text.secondary" aria-live="polite">
          No results
        </Typography>
        <Typography variant="body2">
          Nothing matched “{query.trim()}” in {scopeLabel}.
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button size="small" onClick={onClear}>
            Clear search
          </Button>
          {scoped ? (
            <Button size="small" variant="outlined" onClick={onSearchAll}>
              Search all files
            </Button>
          ) : null}
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Typography
        variant="caption"
        color="text.secondary"
        aria-live="polite"
        sx={{ px: 2, py: 1 }}
      >
        {summary}
      </Typography>
      <Box
        id={listboxId}
        role="listbox"
        aria-label="Search results"
        sx={{ flex: 1, overflow: 'auto', minHeight: 0 }}
      >
        {hits.map((hit) => {
          const active = hit.targetKey === activeKey;
          const item = hit.sourceItem;
          return (
            <Box
              key={hit.targetKey}
              id={optionIdFor(hit.targetKey)}
              ref={active ? activeRef : undefined}
              role="option"
              aria-selected={active}
              data-target-key={hit.targetKey}
              data-active={active ? 'true' : 'false'}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onActivate(hit)}
              onMouseEnter={() => onActiveChange(hit.targetKey)}
              sx={{
                display: 'flex',
                alignItems: compact ? 'flex-start' : 'center',
                gap: 1.5,
                px: 2,
                py: 1,
                cursor: 'pointer',
                borderLeft: 3,
                borderColor: active ? 'primary.main' : 'transparent',
                backgroundColor: active ? 'action.selected' : 'transparent',
                '&:hover': {
                  backgroundColor: active ? 'action.selected' : 'action.hover',
                },
                '&:focus-visible': {
                  outline: (theme) => `2px solid ${theme.palette.primary.main}`,
                  outlineOffset: -2,
                },
              }}
            >
              <Box
                sx={{
                  width: 28,
                  height: 28,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  '& svg': { width: 22, height: 22 },
                }}
              >
                {item.icon}
              </Box>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="body2" noWrap={!compact}>
                  {highlightSearchText(hit.title, query)}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap>
                  {formatSearchLocation(hit.parentPath)}
                  {compact ? ` · ${hit.match.reason}` : ''}
                </Typography>
              </Box>
              {!compact ? (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ flexShrink: 0, ml: 'auto' }}
                >
                  {hit.match.reason}
                </Typography>
              ) : null}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
