import { Box } from '@mui/material';

import { HolographicCardViewItem } from './holographic-card-view-item';
import { FileListViewProps } from './types';

export const HolographicCardView = ({
  items,
  handlers,
  viewConfig,
  getItemProps,
}: FileListViewProps) => {
  return (
    <Box
      role="presentation"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: 3,
        padding: 2,
        justifyItems: 'center',
      }}
    >
      {items.map((item) => (
        <HolographicCardViewItem
          key={item.id}
          item={item}
          handlers={handlers}
          viewConfig={viewConfig}
          getItemProps={getItemProps}
        />
      ))}
    </Box>
  );
};
