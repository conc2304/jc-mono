import { useMemo } from 'react';
import { useTheme } from '@mui/material';

import { buildInsertionZones } from './build-insertion-zones';
import { centerRowGroups } from './center-tile-row-groups';
import {
  PlacedTile,
  ResponsiveBreakpointConfig,
  TileConfig,
  TilePlacementResult,
} from './types';
import { BaseFileSystemItem } from '../../types';

export const useTilePlacement = (
  tileItems: BaseFileSystemItem[],
  config: ResponsiveBreakpointConfig | null,
  containerWidth: number,
  tileOrder: string[] = []
): TilePlacementResult => {
  const theme = useTheme();

  return useMemo(() => {
    if (!containerWidth || !config || tileItems.length === 0) {
      return { placedTiles: [], gridHeight: 0, insertionZones: [] };
    }

    const calculateTileSize = (
      tileConfig: TileConfig,
      breakpointConfig: ResponsiveBreakpointConfig,
      width: number
    ): { width: number; height: number } => {
      if (tileConfig.gridWidth >= 999) {
        return {
          width: width - breakpointConfig.containerPadding * 2,
          height:
            tileConfig.gridHeight * breakpointConfig.gridSize -
            breakpointConfig.tileGap,
        };
      }

      return {
        width:
          tileConfig.gridWidth * breakpointConfig.gridSize -
          breakpointConfig.tileGap,
        height:
          tileConfig.gridHeight * breakpointConfig.gridSize -
          breakpointConfig.tileGap,
      };
    };

    const gridColumns: number = Math.floor(
      (containerWidth - config.containerPadding * 2) / config.gridSize
    );
    const grid: boolean[][] = [];
    const packedTiles: PlacedTile[] = [];
    const fullWidthTileIds = new Set<string>();

    const orderedTiles: BaseFileSystemItem[] =
      tileOrder.length > 0
        ? (tileOrder
            .map((id) => tileItems.find((tile) => tile.id === id))
            .filter(Boolean) as BaseFileSystemItem[])
        : tileItems;

    const initGridRows: number = Math.ceil(orderedTiles.length * 2);
    for (let row = 0; row < initGridRows; row++) {
      grid[row] = new Array(gridColumns).fill(false);
    }

    const canPlaceTile = (
      startRow: number,
      startCol: number,
      tileConfig: TileConfig
    ): boolean => {
      const endRow: number = startRow + tileConfig.gridHeight;
      const endCol: number = startCol + tileConfig.gridWidth;

      if (endCol > gridColumns || startCol < 0 || startRow < 0) return false;

      while (endRow > grid.length) {
        grid.push(new Array(gridColumns).fill(false));
      }

      for (let row = startRow; row < endRow; row++) {
        for (let col = startCol; col < endCol; col++) {
          if (grid[row][col]) return false;
        }
      }
      return true;
    };

    const placeTile = (
      startRow: number,
      startCol: number,
      tileConfig: TileConfig
    ): void => {
      const endRow: number = startRow + tileConfig.gridHeight;
      const endCol: number = startCol + tileConfig.gridWidth;

      for (let row = startRow; row < endRow; row++) {
        for (let col = startCol; col < endCol; col++) {
          grid[row][col] = true;
        }
      }
    };

    const findPlacement = (
      tileConfig: TileConfig
    ): { row: number; col: number } => {
      if (tileConfig.gridWidth >= 999) {
        for (let row = 0; row < grid.length + 10; row++) {
          if (canPlaceTile(row, 0, { ...tileConfig, gridWidth: gridColumns })) {
            return { row, col: 0 };
          }
        }

        const row: number = grid.length;
        while (grid.length < row + tileConfig.gridHeight) {
          grid.push(new Array(gridColumns).fill(false));
        }
        return { row, col: 0 };
      }

      for (let row = 0; row < grid.length + 10; row++) {
        for (let col = 0; col <= gridColumns - tileConfig.gridWidth; col++) {
          if (canPlaceTile(row, col, tileConfig)) {
            return { row, col };
          }
        }
      }

      const row: number = grid.length;
      while (grid.length < row + tileConfig.gridHeight) {
        grid.push(new Array(gridColumns).fill(false));
      }
      return { row, col: 0 };
    };

    orderedTiles.forEach((tile: BaseFileSystemItem, index: number) => {
      const tileConfig: TileConfig =
        config.sizes[tile.tileRenderer?.config.size || 'small'];
      const placement = findPlacement(tileConfig);
      const isFullWidth = tileConfig.gridWidth >= 999;

      const placementConfig = isFullWidth
        ? { ...tileConfig, gridWidth: gridColumns }
        : tileConfig;

      placeTile(placement.row, placement.col, placementConfig);

      const { width: actualWidth, height: actualHeight } = calculateTileSize(
        tileConfig,
        config,
        containerWidth
      );

      const actualX = isFullWidth
        ? config.containerPadding
        : placement.col * config.gridSize + config.containerPadding;

      if (isFullWidth) {
        fullWidthTileIds.add(tile.id);
      }

      packedTiles.push({
        id: tile.id,
        fileData: tile,
        size: tile.tileRenderer?.config.size || 'small',
        color: tile.tileRenderer?.config.color || theme.palette.primary.main,
        x: actualX,
        y: placement.row * config.gridSize + config.containerPadding,
        width: actualWidth,
        height: actualHeight,
        orderIndex: index,
        gridRow: placement.row,
        gridCol: placement.col,
      });
    });

    const placedTiles = centerRowGroups(
      packedTiles,
      gridColumns,
      config.gridSize,
      config.containerPadding,
      config.tileGap,
      { skipTileIds: fullWidthTileIds }
    );

    const insertionZones = buildInsertionZones(placedTiles, fullWidthTileIds);

    const gridHeight: number =
      grid.length * config.gridSize + config.containerPadding * 2;

    return { placedTiles, gridHeight, insertionZones };
  }, [tileItems, config, containerWidth, tileOrder, theme]);
};
