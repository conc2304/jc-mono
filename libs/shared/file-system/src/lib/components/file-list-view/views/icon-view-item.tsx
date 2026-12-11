import { useContext } from 'react';
import { Box, Grid } from '@mui/material';
import { Star } from '@mui/icons-material';

import { FileListItemProps } from './types';
import { FileSystemContext } from '../../../context';
import { useFileSystemItem } from '../../../hooks';
import { FileSystemIcon } from '../../desktop-icon';

export const IconViewItem = ({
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
    <Grid>
      <Box
        {...fileSystemItem.itemProps}
        style={fileSystemItem.mergeStyles({})}
        sx={(theme) => ({
          borderRadius: 1,
          '&:focus-visible': {
            outline: `2px solid ${theme.palette.primary.main}`,
            outlineOffset: '2px',
          },
        })}
      >
        <FileSystemIcon
          name={item.name}
          icon={item.icon}
          isActive={isSelected}
          tagContent={
            item.metadata.favorite && (
              <Star
                style={{
                  fontSize: 12,
                  color: 'warning.main',
                  display: 'inline',
                  lineHeight: 1.5,
                  paddingBottom: '2px',
                  paddingRight: '2px',
                }}
                sx={(theme) => ({
                  color: theme.palette.warning.main,
                  fill: 'currentcolor',
                  fontSize: 16,
                  display: 'inline',
                  lineHeight: 1.5,
                  paddingBottom: '2px',
                  paddingRight: '2px',
                })}
              />
            )
          }
        />
      </Box>
    </Grid>
  );
};
