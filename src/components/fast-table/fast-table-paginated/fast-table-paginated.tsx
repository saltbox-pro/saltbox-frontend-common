import {
  type ColumnDef,
  type ExpandedState,
  type OnChangeFn,
  type PaginationState,
  type Row,
  type RowSelectionState,
  type SortingState,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Empty, Pagination, type PaginationProps, Spin } from "antd";
import {
  type RefObject,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useStableLoading } from "saltbox-common/utils/table-utils";

import type { LoadSource } from "../../../error-handling/create-loader";
import { TableErrorBoundary } from "../../module-error-boundary/boundaries/table-error-boundary";
import { FastTableColGroup } from "../fast-table-col-group";
import { FastTableHeader } from "../fast-table-header/fast-table-header";
import {
  FastTableBodyFallback,
  FastTableRefreshAlert,
  useLoaderBinding,
} from "../fast-table-load-error";
import { FastTableInlineToolbar } from "../fast-table-toolbar/fast-table-inline-toolbar";
import { usePublishFastTableToolbar } from "../fast-table-toolbar/use-publish-fast-table-toolbar";
import { formatFastTableTotal } from "../fast-table-total";
import { useColumnLayout } from "../hooks/use-column-layout";
import { useColumnSizing } from "../hooks/use-column-sizing";
import { type FastTableLocaleOverrides, useFastTableLocale } from "../hooks/use-fast-table-locale";
import { useFastTableSelection } from "../hooks/use-fast-table-selection";
import { useFastTableTokenStyle } from "../hooks/use-fast-table-token-style";
import { useFastTableViewLayout } from "../hooks/use-fast-table-view-layout";
import {
  FAST_TABLE_VIRTUAL_DEFAULT_OVERSCAN,
  type FastTableVirtualScrollOptions,
} from "../hooks/use-fast-table-virtualization";
import { useStableLeafColumnIds } from "../hooks/use-stable-leaf-column-ids";
import type { CellActionLinkComponent } from "../types";
import { applyColumnResizeDefaults } from "../utils/apply-column-resize-defaults";
import {
  buildGroupedRowClassNames,
  type GetRowGroupKey,
} from "../utils/build-grouped-row-class-names";
import { buildResizeColumnConstraintsById } from "../utils/column";
import {
  createClampedColumnSizingChange,
  resolveResizeColumnIds,
} from "../utils/column-sizing-change";
import { FastTableTableRow } from "../virtual-scroll/fast-table-table-row";
import { FastTableVirtualBody } from "../virtual-scroll/fast-table-virtual-body";

import "../fast-table-tokens.css";
import "../fast-table-column-resize.css";
import "./fast-table-paginated.css";

export type FastTablePaginatedProps<DataType> = FastTableVirtualScrollOptions & {
  columns: Array<any>;
  data: Array<DataType>;
  total?: number;
  isLoading?: boolean;
  activeRowId?: string | null;
  pagination: PaginationState;
  paginationMode?: "server" | "local";
  sorting?: SortingState;
  scrollResetKey?: unknown;
  onLazyLoad: (pagination: PaginationState, sorting: SortingState) => void;
  onRowClick?: (
    item: DataType,
    event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>
  ) => void;
  getRowId?: (originalRow: DataType, index: number, parent?: Row<DataType> | undefined) => string;
  onRowSelectionChange?: OnChangeFn<RowSelectionState>;
  rowSelection?: RowSelectionState;
  enableRowSelectionShortcuts?: boolean;
  showSelectionSummary?: boolean;
  locale?: FastTableLocaleOverrides;
  forceExpandAll?: boolean;
  renderSubComponent?: (props: { row: Row<DataType> }) => ReactElement;
  getRowCanExpand?: (row: Row<DataType>) => boolean;
  bodyRef?: RefObject<HTMLTableSectionElement>;
  isRowClickable?: (item: DataType) => boolean;
  actionLinkComponent?: CellActionLinkComponent;
  getRowClassName?: (row: DataType, index: number) => string | undefined;
  getRowGroupKey?: GetRowGroupKey<DataType>;
  tableId: string;
  defaultHiddenColumnIds?: string[];
  enableColumnSettings?: boolean;
  wrapHeaders?: boolean;
  onRefresh?: () => void;
  loader?: LoadSource;
};

function useExpanded({ forceExpandAll }: Pick<FastTablePaginatedProps<unknown>, "forceExpandAll">) {
  const [expanded, setExpanded] = useState<ExpandedState | undefined>(undefined);

  useEffect(() => {
    setExpanded(forceExpandAll || {});
  }, [forceExpandAll]);

  return {
    expanded,
    onExpandedChange: setExpanded,
  };
}

export function FastTablePaginated<DataType>(props: FastTablePaginatedProps<DataType>) {
  return (
    <TableErrorBoundary>
      <FastTablePaginatedContent {...props} />
    </TableErrorBoundary>
  );
}

function FastTablePaginatedContent<DataType>({
  columns,
  data,
  total,
  isLoading = false,
  activeRowId,
  pagination,
  paginationMode = "server",
  sorting,
  scrollResetKey,
  onLazyLoad,
  onRowClick,
  getRowId,
  onRowSelectionChange,
  rowSelection,
  enableRowSelectionShortcuts,
  showSelectionSummary,
  locale,
  useVirtualScroll = false,
  overscan = FAST_TABLE_VIRTUAL_DEFAULT_OVERSCAN,
  estimatedRowHeight = 45,
  estimatedExpandedRowHeight = estimatedRowHeight * 20,
  enableDynamicRowHeight = true,
  forceExpandAll,
  renderSubComponent,
  getRowCanExpand,
  bodyRef,
  isRowClickable,
  actionLinkComponent,
  getRowClassName,
  getRowGroupKey,
  tableId,
  defaultHiddenColumnIds,
  enableColumnSettings = true,
  wrapHeaders = false,
  onRefresh,
  loader,
}: FastTablePaginatedProps<DataType>) {
  useLoaderBinding(loader);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const { stableIsLoading, stableData } = useStableLoading(isLoading, data, {
    delay: 0,
  });
  const pageKey = JSON.stringify([
    pagination.pageIndex,
    pagination.pageSize,
    sorting?.map(({ id, desc }) => [id, desc]) ?? [],
  ]);
  const displayedPage = useRef({ data: stableData, pageKey, scrollResetKey });
  const rowsPending = isLoading || stableData !== data;
  const pageFailed = paginationMode === "server" && loader?.status === "error";

  useLayoutEffect(() => {
    const previous = displayedPage.current;
    const changed =
      previous.pageKey !== pageKey || !Object.is(previous.scrollResetKey, scrollResetKey);
    const container = tableContainerRef.current;
    // После ошибки перехода пагинатор уже новый, а строки ещё от предыдущей страницы.
    const staleRows = pageFailed && changed && stableData.length > 0;
    container?.toggleAttribute("inert", rowsPending || staleRows);
    if (rowsPending || pageFailed || previous.data === stableData) return;

    displayedPage.current = { data: stableData, pageKey, scrollResetKey };
    if (changed && container) container.scrollTop = 0;
  }, [rowsPending, pageFailed, stableData, pageKey, scrollResetKey]);

  const { onExpandedChange, expanded } = useExpanded({ forceExpandAll });
  const {
    columnSizing,
    hasPersistedSizing,
    onColumnSizingChange,
    persistColumnSizing,
    resetColumnSizing,
    syncColumnSizingToColumns,
    seedColumnSizingFromPixels,
  } = useColumnSizing(enableColumnSettings ? tableId : undefined);

  const resizeColumns = useMemo(
    () =>
      applyColumnResizeDefaults(
        columns as Array<ColumnDef<DataType, unknown>>,
        enableColumnSettings
      ),
    [columns, enableColumnSettings]
  );

  const resizeConstraintsById = useMemo(
    () => buildResizeColumnConstraintsById(resizeColumns),
    [resizeColumns]
  );

  const resizeColumnIds = useMemo(() => resolveResizeColumnIds(resizeColumns), [resizeColumns]);

  const { columnOrder, columnVisibility, applyColumnLayout } = useColumnLayout({
    tableId: enableColumnSettings ? tableId : undefined,
    columns: resizeColumns,
    defaultHiddenColumnIds,
  });

  const handleColumnSizingChange = useMemo(
    () =>
      enableColumnSettings
        ? createClampedColumnSizingChange(onColumnSizingChange, resizeColumnIds, (id) =>
            resizeConstraintsById.get(id)
          )
        : onColumnSizingChange,
    [enableColumnSettings, onColumnSizingChange, resizeColumnIds, resizeConstraintsById]
  );

  const table = useReactTable({
    columns: resizeColumns,
    data: stableData,
    getRowId,
    getCoreRowModel: getCoreRowModel<DataType>(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowCanExpand: getRowCanExpand,
    onRowSelectionChange,
    onExpandedChange,
    onColumnSizingChange: handleColumnSizingChange,
    onSortingChange: (updaterOrValue) => {
      const updatedSorting =
        typeof updaterOrValue === "function" ? updaterOrValue(sorting) : updaterOrValue;

      const nextSorting =
        updatedSorting?.map((item) => {
          const column = table.getColumn(item.id);
          const columnDef = column?.columnDef;

          const accessorKey =
            columnDef && "accessorKey" in columnDef && typeof columnDef.accessorKey === "string"
              ? columnDef.accessorKey
              : undefined;

          if (accessorKey && accessorKey !== item.id) {
            return { ...item, backendId: accessorKey };
          }

          return item;
        }) ?? updatedSorting;

      onLazyLoad(pagination, nextSorting);
    },
    onPaginationChange: (updaterOrValue) => {
      const nextPagination =
        typeof updaterOrValue === "function" ? updaterOrValue(pagination) : updaterOrValue;
      onLazyLoad(nextPagination, sorting);
    },
    state: {
      pagination,
      sorting,
      rowSelection: rowSelection ?? {},
      expanded,
      columnSizing,
      columnOrder,
      columnVisibility,
    },
    enableSorting: !!sorting,
    enableColumnResizing: enableColumnSettings,
    columnResizeMode: "onChange",
    manualSorting: true,
    manualPagination: true,
    rowCount: total,
  });

  const { onRowModifierClick, selection } = useFastTableSelection({
    table,
    enableRowSelectionShortcuts,
    showSelectionSummary,
  });

  const rows = table.getRowModel().rows;
  const leafColumns = table.getVisibleLeafColumns();
  const allLeafColumns = table.getAllLeafColumns();
  const { leafColumnIds, leafColumnIdsKey } = useStableLeafColumnIds(leafColumns);
  const { leafColumnIds: allLeafColumnIds } = useStableLeafColumnIds(allLeafColumns);
  const visibleColumnCount = leafColumnIds.length;
  const isResizingColumn = Boolean(table.getState().columnSizingInfo.isResizingColumn);

  const {
    prepareColumnResize,
    headerHeight,
    rowVirtualizer,
    tableStyle,
    fullWidthColumnCount,
    colGroupModel,
  } = useFastTableViewLayout({
    enableColumnResize: enableColumnSettings,
    tableContainerRef,
    leafColumns,
    leafColumnIds,
    leafColumnIdsKey,
    allLeafColumnIds,
    columnSizing,
    hasPersistedSizing,
    isResizingColumn,
    resizeConstraintsById,
    onColumnSizingChange: handleColumnSizingChange,
    persistColumnSizing,
    seedColumnSizingFromPixels,
    syncColumnSizingToColumns,
    useVirtualScroll,
    rows,
    overscan,
    estimatedRowHeight,
    estimatedExpandedRowHeight,
  });

  const groupedRowClassNames = useMemo(
    () => (getRowGroupKey ? buildGroupedRowClassNames(stableData, getRowGroupKey) : undefined),
    [getRowGroupKey, stableData]
  );

  const tableLocale = useFastTableLocale(locale);
  const fastTableTokenStyle = useFastTableTokenStyle();

  const { inlineToolbar, canMoveColumn, moveColumn } = usePublishFastTableToolbar({
    columns: allLeafColumns,
    onApply: applyColumnLayout,
    onRefresh,
    isLoading,
    locale: tableLocale,
    showColumnControls: enableColumnSettings,
    canResetColumnWidths: hasPersistedSizing,
    onResetColumnWidths: resetColumnSizing,
    selection,
  });

  const showTotal: PaginationProps["showTotal"] = (pageTotal) =>
    formatFastTableTotal(tableLocale.total, pageTotal);

  const handlePaginationChange = (page: number, pageSize: number) => {
    table.setPagination({
      pageIndex: page - 1,
      pageSize,
    });
  };

  const getRowClassNames = (row: Row<DataType>) => {
    const groupClassName = groupedRowClassNames?.[row.index];
    const customClassName = getRowClassName?.(row.original, row.index);
    const className = [
      groupClassName,
      customClassName,
      row.id === activeRowId && "fast-table-row-active",
      row.getIsSelected() && "fast-table-row-selected",
      onRowSelectionChange != null && "fast-table-row-selectable",
    ]
      .filter(Boolean)
      .join(" ");

    return className || undefined;
  };

  const shouldShowEmpty = !stableIsLoading && !isLoading && rows.length === 0;
  const shouldRenderVirtualRows = useVirtualScroll && rows.length > 0;

  const renderTableRows = (rowCount?: number) => {
    const rowsToRender = rowCount === undefined ? rows : rows.slice(0, rowCount);
    return rowsToRender.map((row) => {
      const isClickable = Boolean(
        onRowClick && (isRowClickable == null || isRowClickable(row.original))
      );
      return (
        <FastTableTableRow
          key={`${row.id}-group-row`}
          row={row}
          className={getRowClassNames(row)}
          isClickable={isClickable}
          isExpanded={row.getIsExpanded()}
          visibleColumnCount={visibleColumnCount}
          fullWidthColumnCount={fullWidthColumnCount}
          leafColumnIdsKey={leafColumnIdsKey}
          isResizingColumn={isResizingColumn}
          actionLinkComponent={actionLinkComponent}
          onRowClick={onRowClick}
          onRowModifierClick={onRowModifierClick}
          renderSubComponent={renderSubComponent}
        />
      );
    });
  };

  const renderEmptyState = () => {
    return (
      <tr className="empty-state-row">
        <td colSpan={fullWidthColumnCount}>
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={tableLocale.empty} />
        </td>
      </tr>
    );
  };

  const renderTableFooter = () => {
    return (
      <div className="fast-table-summary">
        <div className="fast-table-pagination">
          <Pagination
            size="small"
            current={pagination.pageIndex + 1}
            pageSize={pagination.pageSize}
            total={total}
            showTotal={showTotal}
            showSizeChanger
            pageSizeOptions={[10, 50, 100, 1000]}
            defaultPageSize={50}
            showQuickJumper
            onChange={handlePaginationChange}
          />
        </div>
      </div>
    );
  };

  return (
    <div
      className={`fast-table ${shouldShowEmpty ? "empty" : ""} ${
        useVirtualScroll ? "virtual-scroll" : ""
      } ${enableColumnSettings ? "has-column-resize" : ""} ${
        isResizingColumn ? "is-column-resizing" : ""
      }`}
      style={fastTableTokenStyle}
    >
      {inlineToolbar && <FastTableInlineToolbar model={inlineToolbar} />}
      <FastTableRefreshAlert loader={loader} />
      <Spin
        wrapperClassName="fast-table-spinner-wrapper"
        className="fast-table-spinner"
        spinning={stableIsLoading}
      >
        <div className="fast-table-wrapper" ref={tableContainerRef}>
          <table className={wrapHeaders ? "fast-table-wrap-headers" : undefined} style={tableStyle}>
            <FastTableColGroup {...colGroupModel} />
            <thead>
              <FastTableHeader
                table={table}
                locale={tableLocale}
                hasTrailingColumn={colGroupModel.hasTrailingColumn}
                onPrepareColumnResize={prepareColumnResize}
                canMoveColumn={canMoveColumn}
                onMoveColumn={moveColumn}
              />
            </thead>
            <tbody ref={bodyRef}>
              {shouldShowEmpty &&
                (loader ? (
                  <FastTableBodyFallback
                    loader={loader}
                    colSpan={fullWidthColumnCount}
                    emptyDescription={tableLocale.empty}
                  />
                ) : (
                  renderEmptyState()
                ))}
              {shouldRenderVirtualRows && (
                <FastTableVirtualBody
                  rows={rows}
                  rowVirtualizer={rowVirtualizer}
                  virtualItems={rowVirtualizer.getVirtualItems()}
                  totalSize={rowVirtualizer.getTotalSize()}
                  headerHeight={headerHeight}
                  visibleColumnCount={visibleColumnCount}
                  fullWidthColumnCount={fullWidthColumnCount}
                  leafColumnIdsKey={leafColumnIdsKey}
                  isResizingColumn={isResizingColumn}
                  estimatedRowHeight={estimatedRowHeight}
                  enableDynamicRowHeight={enableDynamicRowHeight}
                  onRowClick={onRowClick}
                  onRowModifierClick={onRowModifierClick}
                  isRowClickable={isRowClickable}
                  getRowClassName={getRowClassNames}
                  renderSubComponent={renderSubComponent}
                  actionLinkComponent={actionLinkComponent}
                />
              )}
              {!shouldRenderVirtualRows && !shouldShowEmpty && renderTableRows()}
            </tbody>
          </table>
        </div>
      </Spin>
      {renderTableFooter()}
    </div>
  );
}
