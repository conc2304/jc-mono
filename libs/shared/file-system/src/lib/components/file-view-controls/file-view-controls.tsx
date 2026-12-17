import { ReactNode, useContext, useState } from 'react';
import {
  Box,
  ButtonGroup,
  capitalize,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  Tooltip,
} from '@mui/material';
import {
  ArrowUpDown,
  LayoutGrid,
  LayoutList,
  ListIcon,
  PanelBottom,
} from 'lucide-react';

import { SortBy, ViewMode } from '@jc/ui-components';

import { FileSystemContext } from '../../context';
import { FolderSortBy } from '../file-manager/sort-folder-items';

const EXPLICIT_SORTS: SortBy[] = ['name', 'date', 'size', 'type'];

function sortLabel(sortBy: FolderSortBy | undefined): string {
  if (!sortBy) return 'Sort';
  if (sortBy === 'recommended') return 'Recommended';
  return sortBy.charAt(0).toUpperCase() + sortBy.slice(1);
}

export const ViewControls = ({
  search,
  disabled = false,
}: {
  search?: ReactNode;
  disabled?: boolean;
}) => {
  const context = useContext(FileSystemContext);
  const [sortMenuAnchor, setSortMenuAnchor] = useState<null | HTMLElement>(
    null
  );
  const recommendedAvailable = Boolean(context?.recommendedSortAvailable);
  const sortOptions: FolderSortBy[] = recommendedAvailable
    ? ['recommended', ...EXPLICIT_SORTS]
    : EXPLICIT_SORTS;
  const reverseDisabled = context?.sortBy === 'recommended';

  const viewModeIcons = {
    details: <ListIcon size={16} />,
    list: <LayoutList size={16} />,
    icons: <LayoutGrid size={16} />,
    cards: <PanelBottom size={16} />,
  };

  return (
    <Box
      sx={{
        p: 1,
        borderBottom: 1,
        borderColor: 'divider',
        display: 'flex',
        gap: 1,
        alignItems: 'center',
        flexWrap: 'wrap',
      }}
    >
      {search}
      <Box
        sx={{
          display: 'flex',
          gap: 1,
          alignItems: 'center',
          opacity: disabled ? 0.45 : 1,
          pointerEvents: disabled ? 'none' : 'auto',
        }}
        aria-disabled={disabled || undefined}
      >
        <ButtonGroup size="small">
          {Object.entries(viewModeIcons).map(([mode, icon]) => (
            <Tooltip
              key={mode}
              title={`${capitalize(mode)} View`}
              placement="bottom"
            >
              <IconButton
                key={mode}
                size="small"
                disabled={disabled}
                color={context?.viewMode === mode ? 'primary' : 'default'}
                onClick={() => context?.setViewMode(mode as ViewMode)}
              >
                {icon}
              </IconButton>
            </Tooltip>
          ))}
        </ButtonGroup>

        <Divider orientation="vertical" flexItem />

        <IconButton
          size="small"
          disabled={disabled}
          aria-label={`Sort by ${sortLabel(context?.sortBy)}`}
          aria-haspopup="menu"
          aria-expanded={Boolean(sortMenuAnchor)}
          onClick={(e) => setSortMenuAnchor(e.currentTarget)}
        >
          <ArrowUpDown size={16} />
        </IconButton>
        <Box
          component="span"
          aria-live="polite"
          sx={{ fontSize: 12, color: 'text.secondary', minWidth: 0 }}
        >
          {sortLabel(context?.sortBy)}
        </Box>
      </Box>

      <Menu
        anchorEl={sortMenuAnchor}
        open={Boolean(sortMenuAnchor)}
        onClose={() => setSortMenuAnchor(null)}
        MenuListProps={{
          'aria-label': 'Sort folder items',
        }}
        onKeyDown={(e) => {
          // Consume Escape so the window hierarchy does not close the window
          if (e.key === 'Escape') {
            e.stopPropagation();
          }
        }}
      >
        {sortOptions.map((sortBy) => (
          <MenuItem
            key={sortBy}
            selected={context?.sortBy === sortBy}
            aria-checked={context?.sortBy === sortBy}
            role="menuitemradio"
            onClick={() => {
              context?.setSorting(
                sortBy,
                sortBy === 'recommended' ? 'asc' : context.sortOrder
              );
              setSortMenuAnchor(null);
            }}
          >
            {sortLabel(sortBy)}
          </MenuItem>
        ))}
        <Divider />
        <MenuItem
          disabled={reverseDisabled}
          onClick={() => {
            if (!context || reverseDisabled) return;
            context.setSorting(
              context.sortBy,
              context.sortOrder === 'asc' ? 'desc' : 'asc'
            );
            setSortMenuAnchor(null);
          }}
        >
          {context?.sortOrder === 'asc' ? 'Descending' : 'Ascending'}
        </MenuItem>
      </Menu>
    </Box>
  );
};
