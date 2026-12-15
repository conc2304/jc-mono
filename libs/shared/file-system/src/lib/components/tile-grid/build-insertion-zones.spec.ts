import { buildInsertionZones } from './build-insertion-zones';
import { centerRowGroups } from './center-tile-row-groups';
import { PlacedTile } from './types';
import { BaseFileSystemItem } from '../../types';

const GRID_SIZE = 40;
const TILE_GAP = 16;
const CONTAINER_PADDING = 48;

function placed(partial: {
  id: string;
  gridRow: number;
  gridCol: number;
  gridWidth: number;
}): PlacedTile {
  return {
    id: partial.id,
    size: 'small',
    color: '#000',
    fileData: { id: partial.id } as BaseFileSystemItem,
    orderIndex: 0,
    gridRow: partial.gridRow,
    gridCol: partial.gridCol,
    width: partial.gridWidth * GRID_SIZE - TILE_GAP,
    height: 8 * GRID_SIZE - TILE_GAP,
    x: partial.gridCol * GRID_SIZE + CONTAINER_PADDING,
    y: partial.gridRow * GRID_SIZE + CONTAINER_PADDING,
  };
}

describe('buildInsertionZones', () => {
  it('uses post-centering x for side zones', () => {
    const packed = [
      placed({ id: 'a', gridRow: 0, gridCol: 0, gridWidth: 8 }),
      placed({ id: 'b', gridRow: 0, gridCol: 8, gridWidth: 8 }),
    ];
    const centered = centerRowGroups(
      packed,
      24,
      GRID_SIZE,
      CONTAINER_PADDING,
      TILE_GAP
    );
    const zones = buildInsertionZones(centered, new Set());
    const leftA = zones.find((z) => z.id === 'left-a');
    const rightB = zones.find((z) => z.id === 'right-b');
    expect(leftA?.x).toBe(centered[0].x - 8);
    expect(rightB?.x).toBe(centered[1].x + centered[1].width + 8 - 4);
  });
});
