import { PlacedTile } from './types';

/** Columns occupied by a placed tile (from pixel width + gap). */
export function gridWidthFromPlacedTile(
  tile: PlacedTile,
  gridSize: number,
  tileGap: number
): number {
  if (gridSize <= 0) return 0;
  return Math.max(1, Math.round((tile.width + tileGap) / gridSize));
}

/** Rows occupied by a placed tile (from pixel height + gap). */
export function gridHeightFromPlacedTile(
  tile: PlacedTile,
  gridSize: number,
  tileGap: number
): number {
  if (gridSize <= 0) return 0;
  return Math.max(1, Math.round((tile.height + tileGap) / gridSize));
}

function rowsOverlap(
  a: PlacedTile,
  b: PlacedTile,
  gridSize: number,
  tileGap: number
): boolean {
  const aEnd = a.gridRow + gridHeightFromPlacedTile(a, gridSize, tileGap);
  const bEnd = b.gridRow + gridHeightFromPlacedTile(b, gridSize, tileGap);
  return a.gridRow < bEnd && b.gridRow < aEnd;
}

function colsOverlap(
  aCol: number,
  aWidth: number,
  bCol: number,
  bWidth: number
): boolean {
  return aCol < bCol + bWidth && bCol < aCol + aWidth;
}

/** Group tiles that share the same top grid row (same-origin shelf). */
export function groupTilesByOriginRow(
  placedTiles: readonly PlacedTile[]
): Map<number, PlacedTile[]> {
  const groups = new Map<number, PlacedTile[]>();
  for (const tile of placedTiles) {
    const existing = groups.get(tile.gridRow);
    if (existing) {
      existing.push(tile);
    } else {
      groups.set(tile.gridRow, [tile]);
    }
  }
  return groups;
}

export type CenterRowGroupsOptions = {
  /** Full-width / mobile tiles — leave at packed x (usually col 0). */
  skipTileIds?: ReadonlySet<string>;
};

type Band = { left: number; right: number };

/**
 * Free horizontal band for a rigid group: between obstacles that sit fully
 * left or fully right of the group's current span (and Y-overlap it).
 */
export function freeBandForGroup(
  group: readonly PlacedTile[],
  foreign: readonly PlacedTile[],
  gridColumns: number,
  gridSize: number,
  tileGap: number
): Band {
  let minCol = Infinity;
  let maxEnd = -Infinity;
  for (const tile of group) {
    const cols = gridWidthFromPlacedTile(tile, gridSize, tileGap);
    minCol = Math.min(minCol, tile.gridCol);
    maxEnd = Math.max(maxEnd, tile.gridCol + cols);
  }

  let left = 0;
  let right = gridColumns;

  for (const other of foreign) {
    if (!group.some((tile) => rowsOverlap(tile, other, gridSize, tileGap))) {
      continue;
    }
    const otherCols = gridWidthFromPlacedTile(other, gridSize, tileGap);
    const otherEnd = other.gridCol + otherCols;
    if (otherEnd <= minCol) {
      left = Math.max(left, otherEnd);
    } else if (other.gridCol >= maxEnd) {
      right = Math.min(right, other.gridCol);
    }
    // Intersecting foreign tiles are coupled separately — ignored here.
  }

  return { left, right: Math.max(left, right) };
}

/**
 * Center each same-origin row group in its free horizontal band.
 * Intersecting Y-overlapping tiles (beside a taller pack) receive the same
 * shift so they stay clear. Already-shifted tiles are skipped later.
 */
export function centerRowGroups(
  placedTiles: readonly PlacedTile[],
  gridColumns: number,
  gridSize: number,
  containerPadding: number,
  tileGap: number,
  options: CenterRowGroupsOptions = {}
): PlacedTile[] {
  if (placedTiles.length === 0 || gridColumns <= 0 || gridSize <= 0) {
    return [...placedTiles];
  }

  const skip = options.skipTileIds;
  const working = placedTiles.map((tile) => ({ ...tile }));
  const byId = new Map(working.map((tile) => [tile.id, tile]));
  const settled = new Set<string>();

  const centerable = working.filter((tile) => !skip?.has(tile.id));
  const groups = groupTilesByOriginRow(centerable);
  const originRows = [...groups.keys()].sort((a, b) => a - b);

  for (const originRow of originRows) {
    const seed = groups.get(originRow);
    if (!seed || seed.length === 0) continue;

    const liveSeed = seed
      .map((tile) => byId.get(tile.id)!)
      .filter((tile) => !settled.has(tile.id));
    if (liveSeed.length === 0) continue;

    // Couple intersecting Y-overlapping unsettled tiles (beside packs).
    const rigid = [...liveSeed];
    const rigidIds = new Set(rigid.map((tile) => tile.id));
    let expanded = true;
    while (expanded) {
      expanded = false;
      let minCol = Infinity;
      let maxEnd = -Infinity;
      for (const tile of rigid) {
        const cols = gridWidthFromPlacedTile(tile, gridSize, tileGap);
        minCol = Math.min(minCol, tile.gridCol);
        maxEnd = Math.max(maxEnd, tile.gridCol + cols);
      }
      for (const other of working) {
        if (
          skip?.has(other.id) ||
          rigidIds.has(other.id) ||
          settled.has(other.id)
        ) {
          continue;
        }
        if (
          !rigid.some((tile) => rowsOverlap(tile, other, gridSize, tileGap))
        ) {
          continue;
        }
        const otherCols = gridWidthFromPlacedTile(other, gridSize, tileGap);
        if (!colsOverlap(minCol, maxEnd - minCol, other.gridCol, otherCols)) {
          continue;
        }
        rigid.push(other);
        rigidIds.add(other.id);
        expanded = true;
      }
    }

    let minCol = Infinity;
    let maxEnd = -Infinity;
    for (const tile of rigid) {
      const cols = gridWidthFromPlacedTile(tile, gridSize, tileGap);
      minCol = Math.min(minCol, tile.gridCol);
      maxEnd = Math.max(maxEnd, tile.gridCol + cols);
    }
    const spanWidth = maxEnd - minCol;
    if (spanWidth <= 0) continue;

    const foreign = working.filter(
      (tile) => !rigidIds.has(tile.id) && !skip?.has(tile.id)
    );
    const band = freeBandForGroup(
      rigid,
      foreign,
      gridColumns,
      gridSize,
      tileGap
    );
    const bandWidth = band.right - band.left;
    if (bandWidth <= 0 || spanWidth >= bandWidth) {
      for (const tile of rigid) settled.add(tile.id);
      continue;
    }

    const targetStart = band.left + Math.floor((bandWidth - spanWidth) / 2);
    const colOffset = targetStart - minCol;
    if (colOffset !== 0) {
      for (const tile of rigid) {
        tile.gridCol += colOffset;
        tile.x = tile.gridCol * gridSize + containerPadding;
      }
    }
    for (const tile of rigid) settled.add(tile.id);
  }

  return working;
}
