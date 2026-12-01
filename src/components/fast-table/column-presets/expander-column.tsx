import { MinusSquareOutlined, PlusSquareOutlined } from "@ant-design/icons";
import type { ColumnDef, Row } from "@tanstack/react-table";
import { Button } from "antd";
import { useTranslation } from "react-i18next";

export const FAST_TABLE_EXPANDER_COLUMN_ID = "expander";

type CreateExpanderColumnOptions = {
  reserveSpace?: boolean;
};

export function FastTableRowExpander<TData>({
  row,
  reserveSpace = false,
}: {
  row: Row<TData>;
  reserveSpace?: boolean;
}) {
  const { t } = useTranslation();

  if (!row.getCanExpand()) {
    if (!reserveSpace) {
      return null;
    }

    return <span className="fast-table-expander-spacer" aria-hidden />;
  }

  const isExpanded = row.getIsExpanded();

  return (
    <Button
      className="fast-table-expander-button"
      icon={isExpanded ? <MinusSquareOutlined /> : <PlusSquareOutlined />}
      size="small"
      type="link"
      aria-label={t(isExpanded ? "fast-table.collapse-row" : "fast-table.expand-row")}
      onClick={(event) => {
        event.stopPropagation();
        row.getToggleExpandedHandler()();
      }}
    />
  );
}

export function createExpanderColumn<TData>(
  options: CreateExpanderColumnOptions = {}
): ColumnDef<TData> {
  const { reserveSpace = false } = options;

  return {
    id: FAST_TABLE_EXPANDER_COLUMN_ID,
    enableResizing: false,
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => <FastTableRowExpander row={row} reserveSpace={reserveSpace} />,
    meta: { width: 49, minWidth: 49, maxWidth: 49, ellipsis: false },
  };
}
