import type { Row } from "@tanstack/react-table";
import { toJS } from "mobx";
import { Fragment, memo, useCallback, useEffect, useRef, useState, type ReactElement } from "react";

import { FAST_TABLE_EXPANDED_ROW_CLASS_NAME } from "saltbox-common/constants/dom-selectors";

import type {
  CellActionLinkComponent,
  FastTableRowClickHandler,
  FastTableRowModifierClickHandler,
} from "../types";
import { areFastTableRowPropsEqual } from "../utils/are-fast-table-row-props-equal";
import { shouldPreventRowClick } from "../utils/should-prevent-row-click";

import { hasCellActions, renderFastTableTableCells } from "./fast-table-cells";

type FastTableTableRowProps<DataType> = {
  row: Row<DataType>;
  className?: string;
  isCurrent?: boolean;
  isClickable: boolean;
  isExpanded: boolean;
  visibleColumnCount: number;
  fullWidthColumnCount: number;
  leafColumnIdsKey: string;
  isResizingColumn: boolean;
  actionLinkComponent?: CellActionLinkComponent;
  virtualIndex?: number;
  rowHeight?: number;
  rowRef?: (node: HTMLElement | null) => void;
  onRowClick?: FastTableRowClickHandler<DataType>;
  onRowModifierClick?: FastTableRowModifierClickHandler<DataType>;
  renderSubComponent?: (props: { row: Row<DataType> }) => ReactElement;
  treeIndentSize?: number;
  showInlineTreeExpander?: boolean;
  lastChildByParent?: ReadonlyMap<string, string>;
};

function FastTableTableRowInner<DataType>({
  row,
  className,
  isCurrent,
  isClickable,
  isExpanded,
  visibleColumnCount,
  fullWidthColumnCount,
  actionLinkComponent,
  virtualIndex,
  rowHeight,
  rowRef,
  onRowClick,
  onRowModifierClick,
  renderSubComponent,
  treeIndentSize = 0,
  showInlineTreeExpander = false,
  lastChildByParent,
}: FastTableTableRowProps<DataType>) {
  const mainRowRef = useRef<HTMLTableRowElement | null>(null);
  const expandedRowRef = useRef<HTMLTableRowElement | null>(null);
  const [hasFocus, setHasFocus] = useState(false);
  const hasActions = row.getVisibleCells().some(hasCellActions);

  const setMainRowRef = useCallback(
    (node: HTMLTableRowElement | null) => {
      mainRowRef.current = node;
      rowRef?.(node);
    },
    [rowRef]
  );

  // The virtualizer observes only the main row, so re-measure it when the expanded row resizes.
  useEffect(() => {
    const expandedRow = expandedRowRef.current;
    if (!rowRef || !expandedRow) return;

    const remeasure = () => {
      if (mainRowRef.current) rowRef(mainRowRef.current);
    };
    const observer = new ResizeObserver(remeasure);
    observer.observe(expandedRow);

    return () => {
      observer.disconnect();
      remeasure();
    };
  }, [isExpanded, rowRef]);

  return (
    <Fragment>
      <tr
        data-index={virtualIndex}
        aria-current={isCurrent || undefined}
        ref={setMainRowRef}
        role={isClickable ? "button" : undefined}
        tabIndex={isClickable || hasActions ? 0 : undefined}
        onFocus={hasActions ? () => setHasFocus(true) : undefined}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
        }}
        className={className}
        style={rowHeight !== undefined ? { height: rowHeight } : undefined}
        onMouseDown={(event) => {
          if (
            onRowModifierClick &&
            (event.ctrlKey || event.metaKey) &&
            !shouldPreventRowClick(event.target as HTMLElement, event.currentTarget)
          ) {
            event.preventDefault();
          }
        }}
        onClick={(event) => {
          const target = event.target as HTMLElement;
          if (shouldPreventRowClick(target, event.currentTarget)) {
            return;
          }
          if (onRowModifierClick?.(row, event)) {
            return;
          }
          if (!onRowClick || !isClickable) return;
          onRowClick(toJS(row.original), event);
        }}
        onKeyDown={
          isClickable
            ? (event) => {
                if (event.key !== "Enter" && event.key !== " ") {
                  return;
                }
                const target = event.target as HTMLElement;
                if (shouldPreventRowClick(target, event.currentTarget)) {
                  return;
                }
                event.preventDefault();
                onRowClick!(toJS(row.original), event);
              }
            : undefined
        }
      >
        {renderFastTableTableCells({
          row,
          hasFocus,
          visibleColumnCount,
          actionLinkComponent,
          treeIndentSize,
          showInlineTreeExpander,
          lastChildByParent,
        })}
        {fullWidthColumnCount > visibleColumnCount && <td aria-hidden />}
      </tr>
      {isExpanded && renderSubComponent && (
        <tr ref={expandedRowRef} className={FAST_TABLE_EXPANDED_ROW_CLASS_NAME}>
          <td colSpan={fullWidthColumnCount}>{renderSubComponent({ row })}</td>
        </tr>
      )}
    </Fragment>
  );
}

export const FastTableTableRow = memo(FastTableTableRowInner, areFastTableRowPropsEqual) as <
  DataType,
>(
  props: FastTableTableRowProps<DataType>
) => ReactElement;
