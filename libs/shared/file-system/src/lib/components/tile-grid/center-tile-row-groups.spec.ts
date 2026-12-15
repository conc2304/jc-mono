import {
  centerRowGroups,
  freeBandForGroup,
  gridWidthFromPlacedTile,
  groupTilesByOriginRow,
} from './center-tile-row-groups';
import { PlacedTile } from './types';
import { BaseFileSystemItem } from '../../types';

const GRID_SIZE = 40;
const TILE_GAP = 16;
const CONTAINER_PADDING = 48;

function stubFile(id: string): BaseFileSystemItem {
  return { id } as BaseFileSystemItem;
}

function placed(partial: {
  id: string;
  gridRow: number;
  gridCol: number;
  gridWidth: number;
  gridHeight?: number;
}): PlacedTile {
  const gridHeight = partial.gridHeight ?? 8;
  return {
    id: partial.id,
    size: 'small',
    color: '#000',
    fileData: stubFile(partial.id),
    orderIndex: 0,
    gridRow: partial.gridRow,
    gridCol: partial.gridCol,
    width: partial.gridWidth * GRID_SIZE - TILE_GAP,
    height: gridHeight * GRID_SIZE - TILE_GAP,
    x: partial.gridCol * GRID_SIZE + CONTAINER_PADDING,
    y: partial.gridRow * GRID_SIZE + CONTAINER_PADDING,
  };
}

function assertNoOverlap(
  tiles: PlacedTile[],
  gridSize: number,
  tileGap: number
): void {
  for (let i = 0; i < tiles.length; i++) {
    for (let j = i + 1; j < tiles.length; j++) {
      const a = tiles[i];
      const b = tiles[j];
      const aCols = Math.round((a.width + tileGap) / gridSize);
      const bCols = Math.round((b.width + tileGap) / gridSize);
      const aRows = Math.round((a.height + tileGap) / gridSize);
      const bRows = Math.round((b.height + tileGap) / gridSize);
      const xOverlap =
        a.gridCol < b.gridCol + bCols && b.gridCol < a.gridCol + aCols;
      const yOverlap =
        a.gridRow < b.gridRow + bRows && b.gridRow < a.gridRow + aRows;
      expect(xOverlap && yOverlap).toBe(false);
    }
  }
}

describe('gridWidthFromPlacedTile', () => {
  it('recovers grid width from pixel size', () => {
    const tile = placed({ id: 'a', gridRow: 0, gridCol: 0, gridWidth: 8 });
    expect(gridWidthFromPlacedTile(tile, GRID_SIZE, TILE_GAP)).toBe(8);
  });
});

describe('groupTilesByOriginRow', () => {
  it('groups by gridRow', () => {
    const tiles = [
      placed({ id: 'a', gridRow: 0, gridCol: 0, gridWidth: 8 }),
      placed({ id: 'b', gridRow: 0, gridCol: 8, gridWidth: 8 }),
      placed({ id: 'c', gridRow: 8, gridCol: 0, gridWidth: 8 }),
    ];
    const groups = groupTilesByOriginRow(tiles);
    expect(groups.get(0)?.map((t) => t.id)).toEqual(['a', 'b']);
    expect(groups.get(8)?.map((t) => t.id)).toEqual(['c']);
  });
});

describe('freeBandForGroup', () => {
  it('respects a tall obstacle on the left', () => {
    const mid = placed({ id: 'mid', gridRow: 8, gridCol: 16, gridWidth: 8 });
    const large = placed({
      id: 'large',
      gridRow: 0,
      gridCol: 0,
      gridWidth: 16,
      gridHeight: 12,
    });
    expect(freeBandForGroup([mid], [large], 28, GRID_SIZE, TILE_GAP)).toEqual({
      left: 16,
      right: 28,
    });
  });
});

describe('centerRowGroups', () => {
  it('centers an incomplete row with equal left/right inset', () => {
    const tiles = [
      placed({ id: 'a', gridRow: 0, gridCol: 0, gridWidth: 8 }),
      placed({ id: 'b', gridRow: 0, gridCol: 8, gridWidth: 8 }),
    ];
    const out = centerRowGroups(
      tiles,
      24,
      GRID_SIZE,
      CONTAINER_PADDING,
      TILE_GAP
    );
    expect(out.map((t) => t.gridCol)).toEqual([4, 12]);
    expect(out[0].x).toBe(4 * GRID_SIZE + CONTAINER_PADDING);
    expect(out[1].x).toBe(12 * GRID_SIZE + CONTAINER_PADDING);
  });

  it('does not shift a full row', () => {
    const tiles = [
      placed({ id: 'a', gridRow: 0, gridCol: 0, gridWidth: 8 }),
      placed({ id: 'b', gridRow: 0, gridCol: 8, gridWidth: 8 }),
      placed({ id: 'c', gridRow: 0, gridCol: 16, gridWidth: 8 }),
    ];
    const out = centerRowGroups(
      tiles,
      24,
      GRID_SIZE,
      CONTAINER_PADDING,
      TILE_GAP
    );
    expect(out.map((t) => t.gridCol)).toEqual([0, 8, 16]);
  });

  it('centers mixed sizes on one origin row as a rigid group', () => {
    const tiles = [
      placed({
        id: 'large',
        gridRow: 0,
        gridCol: 0,
        gridWidth: 16,
        gridHeight: 12,
      }),
      placed({ id: 'small', gridRow: 0, gridCol: 16, gridWidth: 8 }),
    ];
    const out = centerRowGroups(
      tiles,
      28,
      GRID_SIZE,
      CONTAINER_PADDING,
      TILE_GAP
    );
    expect(out.map((t) => t.gridCol)).toEqual([2, 18]);
    expect(out[1].gridCol - out[0].gridCol).toBe(16);
  });

  it('skips full-width tiles', () => {
    const tiles = [
      placed({ id: 'full', gridRow: 0, gridCol: 0, gridWidth: 24 }),
      placed({ id: 'a', gridRow: 8, gridCol: 0, gridWidth: 8 }),
      placed({ id: 'b', gridRow: 8, gridCol: 8, gridWidth: 8 }),
    ];
    const out = centerRowGroups(
      tiles,
      24,
      GRID_SIZE,
      CONTAINER_PADDING,
      TILE_GAP,
      { skipTileIds: new Set(['full']) }
    );
    expect(out.find((t) => t.id === 'full')?.gridCol).toBe(0);
    expect(out.filter((t) => t.id !== 'full').map((t) => t.gridCol)).toEqual([
      4, 12,
    ]);
  });

  it('uses floor for odd leftover (1-col left bias)', () => {
    const tiles = [placed({ id: 'a', gridRow: 0, gridCol: 0, gridWidth: 8 })];
    const out = centerRowGroups(
      tiles,
      25,
      GRID_SIZE,
      CONTAINER_PADDING,
      TILE_GAP
    );
    expect(out[0].gridCol).toBe(8);
  });

  it('couples beside packs with tall neighbors (no overlap)', () => {
    const tiles = [
      placed({
        id: 'large',
        gridRow: 0,
        gridCol: 0,
        gridWidth: 16,
        gridHeight: 12,
      }),
      placed({ id: 'top', gridRow: 0, gridCol: 16, gridWidth: 8 }),
      placed({ id: 'mid', gridRow: 8, gridCol: 16, gridWidth: 8 }),
    ];
    const out = centerRowGroups(
      tiles,
      28,
      GRID_SIZE,
      CONTAINER_PADDING,
      TILE_GAP
    );
    expect(out.find((t) => t.id === 'large')?.gridCol).toBe(2);
    expect(out.find((t) => t.id === 'top')?.gridCol).toBe(18);
    expect(out.find((t) => t.id === 'mid')?.gridCol).toBe(18);
    assertNoOverlap(out, GRID_SIZE, TILE_GAP);
  });

  it('still centers a lower incomplete shelf when an upper shelf is nearly full', () => {
    const tiles = [
      placed({ id: 'u1', gridRow: 0, gridCol: 0, gridWidth: 8 }),
      placed({ id: 'u2', gridRow: 0, gridCol: 8, gridWidth: 8 }),
      placed({ id: 'u3', gridRow: 0, gridCol: 16, gridWidth: 8 }),
      placed({ id: 'low', gridRow: 8, gridCol: 0, gridWidth: 8 }),
    ];
    const out = centerRowGroups(
      tiles,
      28,
      GRID_SIZE,
      CONTAINER_PADDING,
      TILE_GAP
    );
    expect(out.filter((t) => t.gridRow === 0).map((t) => t.gridCol)).toEqual([
      2, 10, 18,
    ]);
    expect(out.find((t) => t.id === 'low')?.gridCol).toBe(10);
    assertNoOverlap(out, GRID_SIZE, TILE_GAP);
  });
});
