import { FormEvent, KeyboardEvent, RefObject } from 'react';
import {
  Box,
  IconButton,
  InputBase,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import { Search, X } from 'lucide-react';

import { folderScopeLabel } from './format-search-location';

import type { FileManagerSearchScope } from './use-file-manager-search';

type FileManagerSearchToolbarProps = {
  query: string;
  scope: FileManagerSearchScope;
  currentPath: string;
  currentFolderName: string;
  compact: boolean;
  compactExpanded: boolean;
  showingResults: boolean;
  activeDescendantId?: string;
  listboxId: string;
  inputId: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onQueryChange: (value: string) => void;
  onScopeChange: (scope: FileManagerSearchScope) => void;
  onClear: () => void;
  onExpand: () => void;
  onCollapse: () => void;
  onInputKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  onCompositionStart: () => void;
  onCompositionEnd: () => void;
  onSubmit: (event: FormEvent) => void;
};

export function FileManagerSearchToolbar({
  query,
  scope,
  currentPath,
  currentFolderName,
  compact,
  compactExpanded,
  showingResults,
  activeDescendantId,
  listboxId,
  inputId,
  inputRef,
  onQueryChange,
  onScopeChange,
  onClear,
  onExpand,
  onCollapse,
  onInputKeyDown,
  onCompositionStart,
  onCompositionEnd,
  onSubmit,
}: FileManagerSearchToolbarProps) {
  const showField = !compact || compactExpanded;
  const showScope = currentPath !== '/';

  const scopeControl = showScope ? (
    <ToggleButtonGroup
      exclusive
      size="small"
      value={scope}
      aria-label="Search scope"
      onChange={(_, next: FileManagerSearchScope | null) => {
        if (next) onScopeChange(next);
      }}
      sx={{ flexShrink: 0 }}
    >
      <ToggleButton value="all" aria-label="All files">
        All files
      </ToggleButton>
      <ToggleButton
        value="folder"
        aria-label={folderScopeLabel(currentPath)}
        title="Includes subfolders"
      >
        {folderScopeLabel(currentPath)}
      </ToggleButton>
    </ToggleButtonGroup>
  ) : null;

  const field = (
    <Box
      component="form"
      onSubmit={onSubmit}
      sx={{
        display: showField ? 'flex' : 'none',
        alignItems: 'center',
        gap: 0.5,
        flex: compact ? '1 1 100%' : '1 1 220px',
        minWidth: compact ? '100%' : 180,
        px: 1,
        py: 0.25,
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        '&:focus-within': {
          borderColor: 'primary.main',
          outline: (theme) => `2px solid ${theme.palette.primary.main}`,
          outlineOffset: 1,
        },
      }}
    >
      {compact ? (
        <IconButton size="small" aria-label="Exit search" onClick={onCollapse}>
          <X size={16} />
        </IconButton>
      ) : (
        <Search size={16} aria-hidden />
      )}
      <InputBase
        id={inputId}
        inputRef={inputRef}
        value={query}
        placeholder="Search files"
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={onInputKeyDown}
        onCompositionStart={onCompositionStart}
        onCompositionEnd={onCompositionEnd}
        inputProps={{
          role: 'combobox',
          'aria-label': 'Search files',
          'aria-autocomplete': 'list',
          'aria-expanded': showingResults,
          'aria-controls': showingResults ? listboxId : undefined,
          'aria-activedescendant': activeDescendantId,
          autoComplete: 'off',
          spellCheck: false,
        }}
        sx={{
          flex: 1,
          fontSize: 13,
          '& input::placeholder': { opacity: 0.7 },
        }}
      />
      {!query && !compact ? (
        <Typography
          component="kbd"
          aria-hidden
          sx={{
            fontSize: 11,
            color: 'text.secondary',
            border: 1,
            borderColor: 'divider',
            borderRadius: 0.5,
            px: 0.5,
            lineHeight: 1.4,
          }}
        >
          /
        </Typography>
      ) : null}
      {query ? (
        <IconButton size="small" aria-label="Clear search" onClick={onClear}>
          <X size={14} />
        </IconButton>
      ) : null}
    </Box>
  );

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        flex: compact && showField ? '1 1 100%' : '1 1 auto',
        minWidth: 0,
        flexWrap: compact && showField ? 'wrap' : 'nowrap',
      }}
    >
      {compact && !showField ? (
        <Tooltip title="Search files" placement="bottom">
          <IconButton size="small" aria-label="Search files" onClick={onExpand}>
            <Search size={16} />
          </IconButton>
        </Tooltip>
      ) : null}
      {field}
      {showField ? scopeControl : compact ? scopeControl : null}
    </Box>
  );
}
