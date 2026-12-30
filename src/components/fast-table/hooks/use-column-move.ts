import { useCallback } from "react";

import {
  type ColumnLayout,
  type ColumnMoveDirection,
  type ColumnSettingsItem,
  buildColumnLayoutFromItems,
  moveItem,
  resolveColumnMoveIndex,
} from "../utils/column-layout";

export type UseColumnMoveArgs = {
  items: ColumnSettingsItem[];
  onApply: (layout: ColumnLayout) => void;
};

export function useColumnMove({ items, onApply }: UseColumnMoveArgs) {
  const canMoveColumn = useCallback(
    (columnId: string, direction: ColumnMoveDirection) =>
      resolveColumnMoveIndex(items, columnId, direction) !== undefined,
    [items]
  );

  const moveColumn = useCallback(
    (columnId: string, direction: ColumnMoveDirection) => {
      const toIndex = resolveColumnMoveIndex(items, columnId, direction);
      if (toIndex === undefined) return;

      const fromIndex = items.findIndex((item) => item.id === columnId);
      onApply(buildColumnLayoutFromItems(moveItem(items, fromIndex, toIndex)));
    },
    [items, onApply]
  );

  return { canMoveColumn, moveColumn };
}
