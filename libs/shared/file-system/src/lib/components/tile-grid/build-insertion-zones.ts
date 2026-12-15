import { InsertionZone, PlacedTile } from './types';

const ZONE_OFFSET = 8;
const ZONE_THICKNESS = 4;

/**
 * Build drag insertion zones from final (post-centering) tile positions.
 */
export function buildInsertionZones(
  placedTiles: readonly PlacedTile[],
  fullWidthTileIds: ReadonlySet<string>
): InsertionZone[] {
  const insertionZones: InsertionZone[] = [];

  placedTiles.forEach((tileData, index) => {
    const isFullWidth = fullWidthTileIds.has(tileData.id);

    insertionZones.push({
      id: `top-${tileData.id}`,
      x: tileData.x,
      y: tileData.y - ZONE_OFFSET,
      width: tileData.width,
      height: ZONE_THICKNESS,
      insertIndex: index,
      type: 'horizontal',
      side: 'top',
    });

    insertionZones.push({
      id: `bottom-${tileData.id}`,
      x: tileData.x,
      y: tileData.y + tileData.height + ZONE_OFFSET - ZONE_THICKNESS,
      width: tileData.width,
      height: ZONE_THICKNESS,
      insertIndex: index + 1,
      type: 'horizontal',
      side: 'bottom',
    });

    if (!isFullWidth) {
      insertionZones.push({
        id: `left-${tileData.id}`,
        x: tileData.x - ZONE_OFFSET,
        y: tileData.y,
        width: ZONE_THICKNESS,
        height: tileData.height,
        insertIndex: index,
        type: 'vertical',
        side: 'left',
      });

      insertionZones.push({
        id: `right-${tileData.id}`,
        x: tileData.x + tileData.width + ZONE_OFFSET - ZONE_THICKNESS,
        y: tileData.y,
        width: ZONE_THICKNESS,
        height: tileData.height,
        insertIndex: index + 1,
        type: 'vertical',
        side: 'right',
      });
    }
  });

  if (placedTiles.length > 0) {
    const firstTile = placedTiles[0];
    insertionZones.unshift({
      id: 'before-all',
      x: firstTile.x,
      y: firstTile.y - 20,
      width: firstTile.width,
      height: 4,
      insertIndex: 0,
      type: 'horizontal',
      side: 'before-all',
    });

    const lastTile = placedTiles[placedTiles.length - 1];
    insertionZones.push({
      id: 'after-all',
      x: lastTile.x,
      y: lastTile.y + lastTile.height + 20,
      width: lastTile.width,
      height: 4,
      insertIndex: placedTiles.length,
      type: 'horizontal',
      side: 'after-all',
    });
  }

  return insertionZones;
}
