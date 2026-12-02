import type { Column, ColumnSizingState } from "@tanstack/react-table";

import type { CellMeta } from "./types";
import {
  analyzeIdleColGroupWidths,
  type ColumnResizeConstraints,
  getColWidthStyle,
  resolveColumnMinWidth,
  resolveColumnWidth,
  resolveLockedColSize,
  resolveNormalizedIdleColWidth,
} from "./utils/column";

export type FastTableColGroupProps<DataType> = {
  leafColumns: Array<Column<DataType, unknown>>;
  hasLockedColumnWidths: boolean;
  fillColumnId: string | undefined;
  lockedColumnSizes: ColumnSizingState | undefined;
  hasTrailingColumn: boolean;
  resizeConstraintsById: Map<string, ColumnResizeConstraints>;
};

export function FastTableColGroup<DataType>({
  leafColumns,
  hasLockedColumnWidths,
  fillColumnId,
  lockedColumnSizes,
  hasTrailingColumn,
  resizeConstraintsById,
}: FastTableColGroupProps<DataType>) {
  const idleDataWidths =
    !hasLockedColumnWidths &&
    leafColumns.some((column) => column.columnDef.meta?.fixedWidth !== undefined)
      ? leafColumns
          .filter((column) => column.columnDef.meta?.fixedWidth === undefined)
          .map((column) => resolveColumnWidth(column))
      : [];
  const idleWidthAnalysis = analyzeIdleColGroupWidths(idleDataWidths);
  // Keep fixed tracks out of the browser's distribution of spare width to CSS lengths.
  const { hasNonPercentageWidths } = idleWidthAnalysis;

  return (
    <colgroup>
      {leafColumns.map((column) => {
        const meta = column.columnDef.meta as CellMeta<DataType> | undefined;

        if (meta?.fixedWidth !== undefined) {
          return (
            <col
              key={column.id}
              style={
                hasNonPercentageWidths
                  ? { width: "0.00001%", minWidth: meta.fixedWidth }
                  : getColWidthStyle(meta.fixedWidth)
              }
            />
          );
        }

        if (hasLockedColumnWidths) {
          const size = resolveLockedColSize(column, fillColumnId, lockedColumnSizes);
          if (size === undefined) {
            return <col key={column.id} />;
          }

          const explicitMinSize = resizeConstraintsById.get(column.id)?.minSize;
          return (
            <col
              key={column.id}
              style={getColWidthStyle(size, {
                minWidth: explicitMinSize,
                maxWidth: meta?.maxWidth,
              })}
            />
          );
        }

        const declaredWidth = resolveColumnWidth(column);
        if (declaredWidth === undefined) {
          return <col key={column.id} />;
        }

        const width = resolveNormalizedIdleColWidth(declaredWidth, idleWidthAnalysis);

        return (
          <col
            key={column.id}
            style={getColWidthStyle(width, {
              minWidth: resolveColumnMinWidth(meta),
              maxWidth: meta?.maxWidth,
            })}
          />
        );
      })}
      {hasTrailingColumn && <col />}
    </colgroup>
  );
}
