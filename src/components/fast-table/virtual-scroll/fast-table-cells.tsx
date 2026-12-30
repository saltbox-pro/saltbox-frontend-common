import type { Cell, Row } from "@tanstack/react-table";
import { type CSSProperties, type ReactNode, useState } from "react";

import { CellActions } from "../cell-actions/cell-actions";
import {
  FAST_TABLE_EXPANDER_COLUMN_ID,
  FastTableRowExpander,
} from "../column-presets/expander-column";
import { FAST_TABLE_SELECT_COLUMN_ID } from "../column-presets/select-column";
import type { CellActionLinkComponent, CellMeta } from "../types";
import { getColumnCellStyle, resolveCellTitle } from "../utils/column";
import { getSortedColumnClassName } from "../utils/column-sort";

import { FastTableCellValue } from "./fast-table-cell-value";
import { FastTableTreeLines } from "./fast-table-tree-lines";

const TREE_SERVICE_COLUMN_IDS = new Set([
  FAST_TABLE_EXPANDER_COLUMN_ID,
  FAST_TABLE_SELECT_COLUMN_ID,
]);

export function hasCellActions<DataType>(cell: Cell<DataType, unknown>) {
  const meta = cell.column.columnDef.meta as CellMeta<DataType> | undefined;
  return Boolean(meta?.showCopy || meta?.renderCopy || meta?.actions?.length);
}

function renderFastTableCellContent<DataType>({
  row,
  cell,
  actionsActive,
  actionLinkComponent,
}: {
  row: Row<DataType>;
  cell: Cell<DataType, unknown>;
  actionsActive?: boolean;
  actionLinkComponent?: CellActionLinkComponent;
}) {
  const meta = cell.column.columnDef.meta as CellMeta<DataType> | undefined;
  const isEllipsis = meta?.ellipsis ?? true;
  const cellTitle =
    meta?.getTitle?.(cell.getValue(), row.original) ??
    (isEllipsis ? resolveCellTitle(meta?.copyValue?.(row.original) ?? cell.getValue()) : undefined);

  return (
    <span className="cell-content">
      <span
        className={`cell-content-text ${isEllipsis ? "cell-content-text-ellipsis" : ""}`}
        title={cellTitle}
      >
        <FastTableCellValue cell={cell} />
      </span>
      {meta && actionsActive !== undefined && (
        <CellActions
          active={actionsActive}
          value={cell.getValue()}
          row={row.original}
          showCopy={meta.showCopy}
          copyValue={meta.copyValue?.(row.original)}
          renderCopy={meta.renderCopy?.(row.original)}
          actions={meta.actions}
          linkComponent={actionLinkComponent}
        />
      )}
    </span>
  );
}

function getFastTableCellClassName<DataType>(
  cell: Cell<DataType, unknown>,
  meta: CellMeta<DataType> | undefined,
  visibleColumnCount: number
) {
  return [
    "cell-with-actions",
    meta?.tdClassName ?? "",
    getSortedColumnClassName(cell.column.getIsSorted(), visibleColumnCount),
    meta?.color ? `cell-color-${meta.color}` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

function wrapWithInlineTreeExpander<DataType>(row: Row<DataType>, content: ReactNode): ReactNode {
  return (
    <span className="fast-table-tree-cell-inner">
      <FastTableRowExpander row={row} reserveSpace />
      {content}
    </span>
  );
}

function getTreeIndentColumnIndex<DataType>(cells: Array<Cell<DataType, unknown>>): number {
  return cells.findIndex((cell) => !TREE_SERVICE_COLUMN_IDS.has(cell.column.id));
}

function withTreeDepthPadding(
  baseStyle: CSSProperties | undefined,
  depthPadding: number
): CSSProperties {
  return {
    ...baseStyle,
    paddingLeft: `calc(var(--fast-table-cell-padding-inline) + ${depthPadding}px)`,
  };
}

type TableCellsProps = {
  hasFocus: boolean;
  visibleColumnCount: number;
  actionLinkComponent?: CellActionLinkComponent;
  treeIndentSize?: number;
  showInlineTreeExpander?: boolean;
  lastChildByParent?: ReadonlyMap<string, string>;
};

function FastTableCell<DataType>({
  cell,
  hasFocus,
  visibleColumnCount,
  actionLinkComponent,
  treeIndentSize = 0,
  showInlineTreeExpander,
  lastChildByParent,
}: TableCellsProps & { cell: Cell<DataType, unknown> }) {
  const [hovered, setHovered] = useState(false);
  const { row } = cell;
  const meta = cell.column.columnDef.meta as CellMeta<DataType> | undefined;
  const baseStyle = getColumnCellStyle(meta);
  const depthPadding = row.depth * treeIndentSize;
  const drawLines = showInlineTreeExpander && lastChildByParent !== undefined;
  const interactive = hasCellActions(cell);
  const content = renderFastTableCellContent({
    row,
    cell,
    actionsActive: interactive ? hasFocus || hovered : undefined,
    actionLinkComponent,
  });

  return (
    <td
      onMouseEnter={interactive ? () => setHovered(true) : undefined}
      onMouseLeave={interactive ? () => setHovered(false) : undefined}
      data-tree-lines={drawLines ? "" : undefined}
      className={getFastTableCellClassName(cell, meta, visibleColumnCount)}
      style={depthPadding > 0 ? withTreeDepthPadding(baseStyle, depthPadding) : baseStyle}
    >
      {drawLines && (
        <FastTableTreeLines
          row={row}
          indentSize={treeIndentSize}
          lastChildByParent={lastChildByParent}
        />
      )}
      {showInlineTreeExpander ? wrapWithInlineTreeExpander(row, content) : content}
    </td>
  );
}

export function renderFastTableTableCells<DataType>({
  row,
  treeIndentSize = 0,
  showInlineTreeExpander,
  ...props
}: TableCellsProps & { row: Row<DataType> }) {
  const cells = row.getVisibleCells();
  const treeIndentColumnIndex = treeIndentSize > 0 ? getTreeIndentColumnIndex(cells) : -1;

  return cells.map((cell, index) => (
    <FastTableCell
      key={cell.id}
      cell={cell}
      treeIndentSize={index === treeIndentColumnIndex ? treeIndentSize : 0}
      showInlineTreeExpander={index === treeIndentColumnIndex && showInlineTreeExpander}
      {...props}
    />
  ));
}
