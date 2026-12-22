import type { Row } from "@tanstack/react-table";
import type { VirtualItem, Virtualizer } from "@tanstack/react-virtual";
import { Fragment, type ReactElement, type ReactNode } from "react";

import type {
  CellActionLinkComponent,
  FastTableRowClickHandler,
  FastTableRowModifierClickHandler,
} from "../types";

import { FastTableTableRow } from "./fast-table-table-row";
import { SyncFixedVirtualRowSize } from "./sync-fixed-virtual-row-size";
import { VirtualSizeSpacer } from "./virtual-size-spacer";
import "./fast-table-virtual-scroll.css";

export type FastTableVirtualBodyProps<DataType> = {
  rows: Array<Row<DataType>>;
  activeRowId?: string | null;
  rowVirtualizer: Virtualizer<HTMLElement, Element>;
  // Чтение измерений может обновить владельца useVirtualizer. Получаем их до рендера тела.
  virtualItems: VirtualItem[];
  totalSize: number;
  headerHeight: number;
  visibleColumnCount: number;
  fullWidthColumnCount: number;
  leafColumnIdsKey: string;
  isResizingColumn: boolean;
  estimatedRowHeight: number;
  enableDynamicRowHeight?: boolean;
  onRowClick?: FastTableRowClickHandler<DataType>;
  onRowModifierClick?: FastTableRowModifierClickHandler<DataType>;
  isRowClickable?: (item: DataType) => boolean;
  getRowClassName?: (row: Row<DataType>) => string | undefined;
  renderSubComponent?: (props: { row: Row<DataType> }) => ReactElement;
  actionLinkComponent?: CellActionLinkComponent;
  treeIndentSize?: number;
  showInlineTreeExpander?: boolean;
  lastChildByParent?: ReadonlyMap<string, string>;
};

export function FastTableVirtualBody<DataType>({
  rows,
  activeRowId,
  rowVirtualizer,
  virtualItems,
  totalSize,
  headerHeight,
  visibleColumnCount,
  fullWidthColumnCount,
  leafColumnIdsKey,
  isResizingColumn,
  estimatedRowHeight,
  enableDynamicRowHeight = true,
  onRowClick,
  onRowModifierClick,
  isRowClickable,
  getRowClassName,
  renderSubComponent,
  actionLinkComponent,
  treeIndentSize = 0,
  showInlineTreeExpander = false,
  lastChildByParent,
}: FastTableVirtualBodyProps<DataType>): ReactNode {
  if (virtualItems.length === 0) return null;

  const firstRow = virtualItems[0];
  const lastRow = virtualItems[virtualItems.length - 1];
  const paddingTop = Math.max(0, firstRow.start - headerHeight);
  // getTotalSize() excludes scrollMargin (the header), while item offsets include it.
  const paddingBottom = Math.max(0, totalSize + headerHeight - lastRow.end);

  return (
    <>
      <VirtualSizeSpacer colSpan={fullWidthColumnCount} height={paddingTop} />
      {virtualItems.map((virtualRow) => {
        const row = rows[virtualRow.index];
        if (!row) return null;

        const isExpanded = row.getIsExpanded();
        const shouldMeasureRow = enableDynamicRowHeight || isExpanded;
        const isClickable = Boolean(
          onRowClick && (isRowClickable == null || isRowClickable(row.original))
        );
        const className = [
          getRowClassName?.(row),
          enableDynamicRowHeight ? undefined : "virtual-row-fixed",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <Fragment key={`${row.id}-group-row`}>
            {!enableDynamicRowHeight && (
              <SyncFixedVirtualRowSize
                active={!isExpanded}
                index={virtualRow.index}
                itemKey={row.id}
                size={estimatedRowHeight}
                rowVirtualizer={rowVirtualizer}
              />
            )}
            <FastTableTableRow
              row={row}
              isCurrent={row.id === activeRowId}
              className={className || undefined}
              isClickable={isClickable}
              isExpanded={isExpanded}
              visibleColumnCount={visibleColumnCount}
              fullWidthColumnCount={fullWidthColumnCount}
              leafColumnIdsKey={leafColumnIdsKey}
              isResizingColumn={isResizingColumn}
              actionLinkComponent={actionLinkComponent}
              virtualIndex={virtualRow.index}
              rowHeight={shouldMeasureRow ? undefined : estimatedRowHeight}
              rowRef={shouldMeasureRow ? rowVirtualizer.measureElement : undefined}
              onRowClick={onRowClick}
              onRowModifierClick={onRowModifierClick}
              renderSubComponent={renderSubComponent}
              treeIndentSize={treeIndentSize}
              showInlineTreeExpander={showInlineTreeExpander}
              lastChildByParent={lastChildByParent}
            />
          </Fragment>
        );
      })}
      <VirtualSizeSpacer colSpan={fullWidthColumnCount} height={paddingBottom} />
    </>
  );
}
