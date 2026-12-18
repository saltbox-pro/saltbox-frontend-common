import type { Row, Table } from "@tanstack/react-table";
import { type MouseEvent, useMemo } from "react";

import { FAST_TABLE_SELECT_COLUMN_ID } from "../column-presets/select-column";

function handleRowModifierClick<T>(row: Row<T>, event: MouseEvent<HTMLElement>) {
  if (!event.ctrlKey && !event.metaKey) return false;
  if (row.getCanSelect()) row.toggleSelected();
  return true;
}

export function useFastTableSelection<DataType>({
  table,
  enableRowSelectionShortcuts,
  showSelectionSummary = true,
}: {
  table: Table<DataType>;
  enableRowSelectionShortcuts?: boolean;
  showSelectionSummary?: boolean;
}) {
  const canSelect = table.options.onRowSelectionChange != null;
  const hasSelectionColumn =
    canSelect &&
    table.getVisibleLeafColumns().some((column) => column.id === FAST_TABLE_SELECT_COLUMN_ID);
  const shortcutsEnabled = canSelect && (enableRowSelectionShortcuts ?? hasSelectionColumn);

  const showSummary = hasSelectionColumn && showSelectionSummary;
  const { rowSelection } = table.getState();
  const { rows } = table.getRowModel();
  const count = useMemo(
    () => (showSummary ? Object.values(rowSelection).filter(Boolean).length : 0),
    [showSummary, rowSelection]
  );
  const selection = useMemo(() => {
    if (!count) return;

    return {
      count,
      pageCount: rows.reduce((total, row) => (rowSelection[row.id] ? total + 1 : total), 0),
      onClear: () => table.setRowSelection({}),
    };
  }, [count, rows, rowSelection, table]);

  return { onRowModifierClick: shortcutsEnabled ? handleRowModifierClick : undefined, selection };
}
