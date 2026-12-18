import type { ColumnDef, HeaderContext } from "@tanstack/react-table";
import { Checkbox } from "antd";
import { useTranslation } from "react-i18next";

export const FAST_TABLE_SELECT_COLUMN_ID = "select";

function PageSelectionHeader<TData>({ table }: HeaderContext<TData, unknown>) {
  const { t } = useTranslation("common");
  return (
    <Checkbox
      className="prevent-row-click"
      aria-label={t("selected-items-counter.select-page")}
      checked={table.getIsAllPageRowsSelected()}
      indeterminate={table.getIsSomePageRowsSelected()}
      onChange={table.getToggleAllPageRowsSelectedHandler()}
    />
  );
}

export function createSelectColumn<TData>(scope: "all" | "page" = "all"): ColumnDef<TData> {
  return {
    id: FAST_TABLE_SELECT_COLUMN_ID,
    enableResizing: false,
    enableHiding: false,
    header:
      scope === "page"
        ? PageSelectionHeader<TData>
        : ({ table }) => (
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
    meta: { fixedWidth: 42 },
  };
}
