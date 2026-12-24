import {
  type ColumnDef,
  ColumnFiltersState,
  ExpandedState,
  OnChangeFn,
  Row,
  RowSelectionState,
  SortingState,
  getCoreRowModel,
  getExpandedRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Empty, Spin } from "antd";
import clsx from "clsx";
import {
  type AriaAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useStableLoading } from "saltbox-common/utils/table-utils";

import type { LoadSource } from "../../../error-handling/create-loader";
import { TableErrorBoundary } from "../../module-error-boundary/boundaries/table-error-boundary";
import { FAST_TABLE_EXPANDER_COLUMN_ID } from "../column-presets/expander-column";
import { FastTableColGroup } from "../fast-table-col-group";
import { FastTableHeader } from "../fast-table-header/fast-table-header";
import {
  FastTableBodyFallback,
  FastTableRefreshAlert,
  useLoaderBinding,
} from "../fast-table-load-error";
import { FastTableInlineToolbar } from "../fast-table-toolbar/fast-table-inline-toolbar";
import { usePublishFastTableToolbar } from "../fast-table-toolbar/use-publish-fast-table-toolbar";
import { FastTableTotalBar } from "../fast-table-total";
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
import { useScrollResetOnRowsChange } from "../hooks/use-scroll-reset-on-rows-change";
import { useStableLeafColumnIds } from "../hooks/use-stable-leaf-column-ids";
import { applyColumnResizeDefaults } from "../utils/apply-column-resize-defaults";
import { centerVirtualRow } from "../utils/center-virtual-row";
import { buildResizeColumnConstraintsById } from "../utils/column";
import {
  createClampedColumnSizingChange,
  resolveResizeColumnIds,
} from "../utils/column-sizing-change";
import { FastTableTableRow } from "../virtual-scroll/fast-table-table-row";
import { FastTableVirtualBody } from "../virtual-scroll/fast-table-virtual-body";
import "../fast-table-tokens.css";
import "../fast-table-column-resize.css";
import "./fast-table-listed.css";

export type FastTableListedProps<DataType> = FastTableVirtualScrollOptions & {
  columns: Array<any>;
  data: Array<DataType>;
  total?: number;
  isEmpty?: boolean;
  isLoading?: boolean;
  hideFooter?: boolean;
  forceExpandAll?: boolean;
  expandResetKey?: string | number | null;
  /** Reset vertical scroll once rows for a new key are displayed. */
  scrollResetKey?: unknown;
  getSubRows?: (originalRow: DataType) => DataType[] | undefined;
  treeIndentSize?: number;
  showTreeExpander?: boolean;
  /** Connect rows in the inline tree column. Off by default. */
  showTreeLines?: boolean;
  activeRowId?: string | null;
  /** Keep the first row mounted outside the virtual window and pin it under the header. */
  keepFirstRowMounted?: boolean;
  /** Center the active virtual row when its position changes. */
  centerActiveRow?: boolean;
  isRowActive?: (item: DataType) => boolean;
  onRowClick?: (
    item: DataType,
    event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>
  ) => void;
  isRowClickable?: (item: DataType) => boolean;
  renderSubComponent?: (props: { row: Row<DataType> }) => React.ReactElement;
  getRowCanExpand?: (row: Row<DataType>) => boolean;
  columnFilters?: ColumnFiltersState;
  sorting?: SortingState;
  onSortingChange?: OnChangeFn<SortingState>;
  getRowId?: (originalRow: DataType, index: number, parent?: Row<DataType> | undefined) => string;
  onRowSelectionChange?: OnChangeFn<RowSelectionState>;
  rowSelection?: RowSelectionState;
  enableRowSelectionShortcuts?: boolean;
  showSelectionSummary?: boolean;
  locale?: FastTableLocaleOverrides;
  tableAria?: AriaAttributes;
  bodyRef?: RefObject<HTMLTableSectionElement>;
  tableId: string;
  defaultHiddenColumnIds?: string[];
  enableColumnSettings?: boolean;
  wrapHeaders?: boolean;
  compactLoader?: boolean;
  onRefresh?: () => void;
  loader?: LoadSource;
};

const DEFAULT_TREE_INDENT_SIZE = 22;

function useExpanded({
  forceExpandAll,
  expandResetKey,
}: Pick<FastTableListedProps<unknown>, "forceExpandAll" | "expandResetKey">) {
  const [expanded, setExpanded] = useState<ExpandedState | undefined>(undefined);

  useEffect(() => {
    setExpanded(forceExpandAll ? true : {});
  }, [forceExpandAll, expandResetKey]);

  return {
    expanded,
    onExpandedChange: setExpanded,
  };
}

export function FastTableListed<DataType>(props: FastTableListedProps<DataType>) {
  return (
    <TableErrorBoundary>
      <FastTableListedContent {...props} />
    </TableErrorBoundary>
  );
}

function FastTableListedContent<DataType>({
  columns,
  data,
  total,
  isEmpty,
  isLoading,
  hideFooter,
  forceExpandAll,
  expandResetKey,
  scrollResetKey,
  getSubRows,
  treeIndentSize,
  showTreeExpander,
  showTreeLines = false,
  activeRowId,
  keepFirstRowMounted = false,
  centerActiveRow = false,
  isRowActive,
  onRowClick,
  isRowClickable,
  renderSubComponent,
  getRowCanExpand,
  sorting,
  onSortingChange,
  getRowId,
  locale,
  tableAria,
  bodyRef,
  onRowSelectionChange,
  rowSelection,
  enableRowSelectionShortcuts,
  showSelectionSummary,
  tableId,
  defaultHiddenColumnIds,
  enableColumnSettings = true,
  wrapHeaders = false,
  compactLoader = false,
  onRefresh,
  useVirtualScroll = false,
  overscan = FAST_TABLE_VIRTUAL_DEFAULT_OVERSCAN,
  estimatedRowHeight = 45,
  estimatedExpandedRowHeight = estimatedRowHeight * 20,
  enableDynamicRowHeight = true,
  loader,
}: FastTableListedProps<DataType>) {
  useLoaderBinding(loader);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const { stableIsLoading, stableData } = useStableLoading(Boolean(isLoading), data, {
    delay: 0,
  });
  const rowsPending = Boolean(isLoading) || stableData !== data;
  const scrollKeys = useMemo(() => [scrollResetKey], [scrollResetKey]);

  useScrollResetOnRowsChange({
    containerRef: tableContainerRef,
    data: stableData,
    keys: scrollKeys,
    pending: rowsPending,
    failed: loader?.status === "error",
    blockStaleRows: false,
  });

  const tableLocale = useFastTableLocale(locale);
  const fastTableTokenStyle = useFastTableTokenStyle();
  const isTreeMode = getSubRows != null;
  const effectiveTreeIndentSize = treeIndentSize ?? (isTreeMode ? DEFAULT_TREE_INDENT_SIZE : 0);
  const hasExpanderColumn = useMemo(
    () =>
      (columns as Array<ColumnDef<DataType, unknown>>).some(
        (column) => column.id === FAST_TABLE_EXPANDER_COLUMN_ID
      ),
    [columns]
  );
  const effectiveShowTreeExpander = showTreeExpander ?? (isTreeMode && !hasExpanderColumn);
  const { onExpandedChange, expanded } = useExpanded({ forceExpandAll, expandResetKey });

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
    getSubRows,
    getCoreRowModel: getCoreRowModel<DataType>(),
    getRowCanExpand,
    getExpandedRowModel: getExpandedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: false,
    filterFns: {},
    onSortingChange,
    onExpandedChange,
    onRowSelectionChange,
    onColumnSizingChange: handleColumnSizingChange,
    state: {
      sorting,
      expanded,
      rowSelection: rowSelection ?? {},
      columnSizing,
      columnOrder,
      columnVisibility,
    },
    enableSorting: !!sorting,
    enableColumnResizing: enableColumnSettings,
    columnResizeMode: "onChange",
  });

  const { onRowModifierClick, selection } = useFastTableSelection({
    table,
    enableRowSelectionShortcuts,
    showSelectionSummary,
  });

  const rows = table.getRowModel().rows;
  const lastChildByParent = useMemo(() => {
    if (!showTreeLines || !effectiveShowTreeExpander || effectiveTreeIndentSize <= 0) return;
    // Учитываем фильтрацию и сортировку до того, как виртуализатор ограничит набор строк.
    const lastChildren = new Map<string, string>();
    for (const row of rows) {
      if (row.parentId != null) lastChildren.set(row.parentId, row.id);
    }
    return lastChildren;
  }, [rows, showTreeLines, effectiveShowTreeExpander, effectiveTreeIndentSize]);
  const leafColumns = table.getVisibleLeafColumns();
  const allLeafColumns = table.getAllLeafColumns();
  const { leafColumnIds, leafColumnIdsKey } = useStableLeafColumnIds(leafColumns);
  const { leafColumnIds: allLeafColumnIds } = useStableLeafColumnIds(allLeafColumns);
  const visibleColumnCount = leafColumnIds.length;
  const isResizingColumn = Boolean(table.getState().columnSizingInfo.isResizingColumn);

  const shouldRenderVirtualRows = useVirtualScroll && !isEmpty && !isLoading && rows.length > 0;
  const hasContextRow = shouldRenderVirtualRows && keepFirstRowMounted;
  const virtualRows = useMemo(() => (hasContextRow ? rows.slice(1) : rows), [hasContextRow, rows]);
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
    hasContextRow,
    rows: virtualRows,
    overscan,
    estimatedRowHeight,
    estimatedExpandedRowHeight,
  });

  const activeIndex =
    shouldRenderVirtualRows && centerActiveRow && activeRowId != null
      ? virtualRows.findIndex((row) => row.id === activeRowId)
      : -1;
  const viewportHeight = rowVirtualizer.scrollRect?.height;
  useLayoutEffect(() => {
    if (activeIndex >= 0 && viewportHeight && headerHeight) {
      return centerVirtualRow(rowVirtualizer, activeIndex);
    }
  }, [activeIndex, activeRowId, viewportHeight, headerHeight, rowVirtualizer]);

  const getRowClassNames = (row: Row<DataType>) =>
    clsx(
      (row.id === activeRowId || isRowActive?.(row.original)) && "fast-table-row-active",
      row.getIsSelected() && "fast-table-row-selected"
    ) || undefined;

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

  const renderTableRows = (items = rows, rowClassName?: string) => {
    return items.map((row) => {
      const isClickable = Boolean(
        onRowClick && (isRowClickable == null || isRowClickable(row.original))
      );
      return (
        <FastTableTableRow
          key={`${row.id}-group-row`}
          row={row}
          isCurrent={row.id === activeRowId}
          className={clsx(getRowClassNames(row), rowClassName) || undefined}
          isClickable={isClickable}
          isExpanded={row.getIsExpanded()}
          visibleColumnCount={visibleColumnCount}
          fullWidthColumnCount={fullWidthColumnCount}
          leafColumnIdsKey={leafColumnIdsKey}
          isResizingColumn={isResizingColumn}
          onRowClick={onRowClick}
          onRowModifierClick={onRowModifierClick}
          renderSubComponent={renderSubComponent}
          treeIndentSize={effectiveTreeIndentSize}
          showInlineTreeExpander={effectiveShowTreeExpander}
          lastChildByParent={lastChildByParent}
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
    if (total === undefined) {
      return (
        <div className="fast-table-summary">
          <div className="fast-table-pagination" />
        </div>
      );
    }

    return <FastTableTotalBar label={tableLocale.total} total={total} />;
  };

  const showLoadingPlaceholder = (Boolean(isLoading) || stableIsLoading) && rows.length === 0;

  return (
    <div
      className={clsx(
        "fast-table",
        isEmpty && "empty",
        showLoadingPlaceholder && "loading",
        useVirtualScroll && "virtual-scroll",
        enableColumnSettings && "has-column-resize",
        isResizingColumn && "is-column-resizing",
        compactLoader && "fast-table-compact-loader"
      )}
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
          <table
            {...tableAria}
            className={wrapHeaders ? "fast-table-wrap-headers" : undefined}
            style={tableStyle}
          >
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
              {hasContextRow && renderTableRows(rows.slice(0, 1), "fast-table-context-row")}
              {shouldRenderVirtualRows && (
                <FastTableVirtualBody
                  rows={virtualRows}
                  activeRowId={activeRowId}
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
                  treeIndentSize={effectiveTreeIndentSize}
                  showInlineTreeExpander={effectiveShowTreeExpander}
                  lastChildByParent={lastChildByParent}
                />
              )}
              {!shouldRenderVirtualRows && renderTableRows()}
              {isEmpty &&
                !isLoading &&
                !stableIsLoading &&
                (loader ? (
                  <FastTableBodyFallback
                    loader={loader}
                    colSpan={fullWidthColumnCount}
                    emptyDescription={tableLocale.empty}
                  />
                ) : (
                  renderEmptyState()
                ))}
              {showLoadingPlaceholder && (
                <tr className="loading-state-row" aria-hidden="true">
                  <td colSpan={fullWidthColumnCount}>
                    <div className="fast-table-loading-placeholder" />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Spin>
      {!hideFooter && renderTableFooter()}
    </div>
  );
}
