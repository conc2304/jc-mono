import { useContext } from 'react';
import { Box, TableCell, TableRow } from '@mui/material';
import { Star } from '@mui/icons-material';

import { FileListItemProps } from './types';
import { FileSystemContext } from '../../../context';
import { useFileSystemItem } from '../../../hooks';

export const DetailsViewItem = ({
  item,
  handlers,
  viewConfig,
  getItemProps,
}: FileListItemProps) => {
  const context = useContext(FileSystemContext);
  const isSelected = !!context?.selectedItems.includes(item.id);
  const compositeProps = getItemProps?.(item.id, {
    selected: isSelected,
    label: item.name,
  });

  const fileSystemItem = useFileSystemItem(
    item,
    handlers,
    viewConfig,
    compositeProps
  );

  return (
    <TableRow
      hover
      selected={isSelected}
      draggable
      {...fileSystemItem.itemProps}
      sx={{
        ...fileSystemItem.mergeStyles({
          cursor: 'pointer',
          borderWidth: 0,
          borderTopWidth: '2px',
          borderBottomWidth: '2px',
          borderStyle: 'solid',
          borderColor: isSelected ? 'primary.main' : 'transparent',
          transition: 'border-color 0.75s ease-out',
        }),
        '&:hover': {
          borderColor: 'secondary.main',
          transition: 'border-color 0s ease-in',
        },
        '&:focus-visible': {
          outline: (theme) => `2px solid ${theme.palette.primary.main}`,
          outlineOffset: '-2px',
        },
      }}
    >
      <TableCell>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {item.icon}
          {item.name}
          {item.metadata.favorite && (
            <Star
              sx={{ color: 'warning.main', fontSize: 12 }}
              fill="currentColor"
            />
          )}
        </Box>
      </TableCell>
      <TableCell>{item.dateModified.toLocaleDateString()}</TableCell>
      <TableCell>
        {item.size ? `${Math.round(item.size / 1024)} KB` : '-'}
      </TableCell>
      <TableCell>
        {item.type === 'folder'
          ? 'Folder'
          : item.extension?.toUpperCase() || 'File'}
      </TableCell>
    </TableRow>
  );
};
