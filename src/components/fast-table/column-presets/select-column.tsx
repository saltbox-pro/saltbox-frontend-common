import type { ColumnDef } from "@tanstack/react-table";
import { Checkbox } from "antd";

export const FAST_TABLE_SELECT_COLUMN_ID = "select";

export function createSelectColumn<TData>(): ColumnDef<TData> {
  return {
    id: FAST_TABLE_SELECT_COLUMN_ID,
    enableResizing: false,
    enableHiding: false,
    header: ({ table }) => (
      <Checkbox
        className="prevent-row-click"
        checked={table.getIsAllRowsSelected()}
        indeterminate={table.getIsSomeRowsSelected()}
        onChange={table.getToggleAllRowsSelectedHandler()}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        className="prevent-row-click"
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onChange={row.getToggleSelectedHandler()}
      />
    ),
    meta: { width: 42, minWidth: 42, maxWidth: 42 },
  };
}
