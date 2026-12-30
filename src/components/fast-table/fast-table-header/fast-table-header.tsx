import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  CaretDownOutlined,
  CaretUpOutlined,
  MoreOutlined,
  VerticalLeftOutlined,
  VerticalRightOutlined,
} from "@ant-design/icons";
import { flexRender, Header, SortDirection, Table } from "@tanstack/react-table";
import { Tooltip } from "antd";
import { memo, type MouseEvent, type ReactNode, type TouchEvent, useState } from "react";

import { Dropdown } from "../../antd-wrappers/dropdown";
import type { CellMeta } from "../types";
import { getColumnCellStyle } from "../utils/column";
import type { ColumnMoveDirection } from "../utils/column-layout";
import { getSortedColumnClassName } from "../utils/column-sort";

import "./fast-table-header.css";

export type FastTableHeaderProps<DataType> = {
  table: Table<DataType>;
  locale: HeaderLocale;
  hasTrailingColumn?: boolean;
  onPrepareColumnResize?: () => void;
  canMoveColumn?: (columnId: string, direction: ColumnMoveDirection) => boolean;
  onMoveColumn?: (columnId: string, direction: ColumnMoveDirection) => void;
};

export type HeaderLocale = {
  sortAscending?: string;
  sortDescending?: string;
  clearSort?: string;
  columnMenu?: string;
  moveColumnToStart?: string;
  moveColumnLeft?: string;
  moveColumnRight?: string;
  moveColumnToEnd?: string;
};

type HeaderContentProps = Pick<
  FastTableHeaderProps<unknown>,
  "locale" | "canMoveColumn" | "onMoveColumn"
> & {
  columnId: string;
  sortDirection: SortDirection | false;
  nextSortOrder?: SortDirection | false;
  children: ReactNode;
};

function HeaderContent({
  columnId,
  locale,
  sortDirection,
  nextSortOrder,
  canMoveColumn,
  onMoveColumn,
  children,
}: HeaderContentProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMenuTooltipOpen, setIsMenuTooltipOpen] = useState(false);
  const canSort = nextSortOrder !== undefined;

  const handleMenuOpenChange = (open: boolean) => {
    setIsMenuOpen(open);
    setIsMenuTooltipOpen(false);
  };

  const getSortTitle = () => {
    if (!canSort) return undefined;
    if (nextSortOrder === "asc") return locale.sortAscending;
    if (nextSortOrder === "desc") return locale.sortDescending;
    return locale.clearSort;
  };

  const sortTooltipProps = {
    title: getSortTitle(),
    classNames: { root: "fast-table-sort-tooltip" },
  };

  const getSortDirectionClass = (direction: SortDirection) => {
    return sortDirection === direction ? "active" : "";
  };

  const buildMoveMenuItem = (
    key: string,
    direction: ColumnMoveDirection,
    label: string | undefined,
    icon: ReactNode
  ) => ({
    key,
    icon,
    label,
    disabled: !canMoveColumn?.(columnId, direction),
    onClick: () => onMoveColumn?.(columnId, direction),
  });

  const moveMenuItems = [
    buildMoveMenuItem(
      "move-to-start",
      "start",
      locale.moveColumnToStart,
      <VerticalRightOutlined />
    ),
    buildMoveMenuItem("move-left", "left", locale.moveColumnLeft, <ArrowLeftOutlined />),
    buildMoveMenuItem("move-right", "right", locale.moveColumnRight, <ArrowRightOutlined />),
    buildMoveMenuItem("move-to-end", "end", locale.moveColumnToEnd, <VerticalLeftOutlined />),
  ];

  const canShowMenu = Boolean(onMoveColumn) && moveMenuItems.some((item) => !item.disabled);

  const titleNode = <span className="fast-table-header-title">{children}</span>;

  const sorterNode = (
    <span className="fast-table-sorter">
      <CaretUpOutlined className={`sort-icon sort-icon-up ${getSortDirectionClass("asc")}`} />
      <CaretDownOutlined className={`sort-icon sort-icon-down ${getSortDirectionClass("desc")}`} />
    </span>
  );

  return (
    <>
      {canSort ? <Tooltip {...sortTooltipProps}>{titleNode}</Tooltip> : titleNode}

      {canShowMenu && (
        <span
          role="presentation"
          className="fast-table-header-menu-anchor"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <Dropdown
            trigger={["click"]}
            menu={{ items: moveMenuItems }}
            onOpenChange={handleMenuOpenChange}
          >
            <Tooltip
              title={locale.columnMenu}
              open={isMenuTooltipOpen && !isMenuOpen}
              onOpenChange={setIsMenuTooltipOpen}
            >
              <button
                type="button"
                aria-label={locale.columnMenu}
                className={`fast-table-header-menu ${isMenuOpen ? "is-open" : ""}`}
              >
                <MoreOutlined />
              </button>
            </Tooltip>
          </Dropdown>
        </span>
      )}

      {canSort && <Tooltip {...sortTooltipProps}>{sorterNode}</Tooltip>}
    </>
  );
}

// A custom header can read live table state, for example the page selection.
const StaticHeaderContent = memo(HeaderContent);

type HeaderCellProps<DataType> = Omit<
  FastTableHeaderProps<DataType>,
  "table" | "hasTrailingColumn"
> & {
  header: Header<DataType, unknown>;
  visibleColumnCount: number;
  isLastLeafColumn: boolean;
  isResizingColumn: boolean;
};

function FastTableHeaderCell<DataType>({
  header,
  locale,
  visibleColumnCount,
  isLastLeafColumn,
  isResizingColumn,
  onPrepareColumnResize,
  canMoveColumn,
  onMoveColumn,
}: HeaderCellProps<DataType>) {
  const canSort = header.column.getCanSort();
  const canResize = header.column.getCanResize() && !isLastLeafColumn;

  const title = header.column.columnDef.header;
  const sortDirection = header.column.getIsSorted();
  const Content = typeof title === "string" ? StaticHeaderContent : HeaderContent;

  const getThClasses = () => {
    const metaClassName =
      (header.column.columnDef.meta as { thClassName?: string })?.thClassName ?? "";
    const sortableClassName = canSort ? "fast-table-column-has-sorters" : "";
    const sortedClassName = getSortedColumnClassName(sortDirection, visibleColumnCount);
    const resizingClassName = header.column.getIsResizing() ? "fast-table-column-resizing" : "";

    return [
      "fast-table-header-cell",
      metaClassName,
      sortableClassName,
      sortedClassName,
      resizingClassName,
    ]
      .filter(Boolean)
      .join(" ");
  };

  const headerInner = header.isPlaceholder ? null : (
    <div
      className="fast-table-header"
      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
      role={canSort ? "button" : undefined}
      tabIndex={canSort ? 0 : undefined}
      onKeyDown={
        canSort
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                header.column.getToggleSortingHandler()?.(e);
              }
            }
          : undefined
      }
    >
      <Content
        columnId={header.column.id}
        locale={locale}
        sortDirection={sortDirection}
        nextSortOrder={canSort ? header.column.getNextSortingOrder() : undefined}
        canMoveColumn={canMoveColumn}
        onMoveColumn={header.column.getCanHide() ? onMoveColumn : undefined}
      >
        {flexRender(title, header.getContext())}
      </Content>
    </div>
  );

  const handleResizeStart = (event: MouseEvent | TouchEvent) => {
    onPrepareColumnResize?.();
    header.getResizeHandler()(event);
  };

  const meta = header.column.columnDef.meta as CellMeta<DataType> | undefined;
  const columnBoxStyle = getColumnCellStyle(meta);
  const thStyle =
    columnBoxStyle || isResizingColumn
      ? {
          ...columnBoxStyle,
          ...(isResizingColumn ? { userSelect: "none" as const } : undefined),
        }
      : undefined;

  return (
    <th className={getThClasses()} style={thStyle}>
      <div className="fast-table-header-cell-inner">
        {headerInner}

        {canResize && (
          <button
            type="button"
            aria-label={`Resize ${header.column.id} column`}
            onMouseDown={handleResizeStart}
            onTouchStart={handleResizeStart}
            onClick={(e) => e.stopPropagation()}
            className={`fast-table-resize-handle ${header.column.getIsResizing() ? "is-resizing" : ""}`}
          />
        )}
      </div>
    </th>
  );
}

export function FastTableHeader<DataType>({
  table,
  locale,
  hasTrailingColumn = false,
  onPrepareColumnResize,
  canMoveColumn,
  onMoveColumn,
}: FastTableHeaderProps<DataType>) {
  const leafColumns = table.getVisibleLeafColumns();
  const visibleColumnCount = leafColumns.length;
  const lastLeafColumnId = leafColumns[leafColumns.length - 1]?.id;
  const isResizingColumn = Boolean(table.getState().columnSizingInfo.isResizingColumn);

  return table.getHeaderGroups().map((headerGroup) => (
    <tr key={headerGroup.id}>
      {headerGroup.headers.map((header) => (
        <FastTableHeaderCell
          key={header.id}
          header={header}
          locale={locale}
          visibleColumnCount={visibleColumnCount}
          isLastLeafColumn={header.column.id === lastLeafColumnId}
          isResizingColumn={isResizingColumn}
          onPrepareColumnResize={onPrepareColumnResize}
          canMoveColumn={canMoveColumn}
          onMoveColumn={onMoveColumn}
        />
      ))}
      {hasTrailingColumn && <th aria-hidden="true" />}
    </tr>
  ));
}
