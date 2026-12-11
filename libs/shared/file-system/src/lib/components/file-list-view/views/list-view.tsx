import { List } from '@mui/material';

import { ListViewItem } from './list-view-item';
import { FileListViewProps } from './types';

export const ListView = ({
  items,
  handlers,
  viewConfig,
  getItemProps,
}: FileListViewProps) => {
  return (
    <List className="FileListView--root" role="presentation">
      {items.map((item) => (
        <ListViewItem
          key={item.id}
          item={item}
          handlers={handlers}
          viewConfig={viewConfig}
          getItemProps={getItemProps}
        />
      ))}
    </List>
  );
};
