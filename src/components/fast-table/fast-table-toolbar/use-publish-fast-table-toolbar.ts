import type { Column } from "@tanstack/react-table";
import { useLayoutEffect, useMemo, useRef } from "react";

import { useColumnMove } from "../hooks/use-column-move";
import { buildColumnSettingsItems, type ColumnLayout } from "../utils/column-layout";

import { useFastTableToolbarStore, useHasExternalToolbar } from "./fast-table-toolbar-context";
import type { FastTableToolbarModel, FastTableToolbarOwner } from "./fast-table-toolbar-store";

type ToolbarOptions<T> = Omit<FastTableToolbarModel, "columnSettings" | "refresh"> & {
  columns: Column<T, unknown>[];
  onApply: (layout: ColumnLayout) => void;
  onRefresh?: () => void;
  isLoading?: boolean;
};

export function usePublishFastTableToolbar<T>({
  columns,
  onApply,
  onRefresh,
  isLoading = false,
  locale,
  showColumnControls,
  canResetColumnWidths,
  onResetColumnWidths,
  selection,
}: ToolbarOptions<T>) {
  const columnSettings = useMemo(
    () => ({ items: buildColumnSettingsItems(columns), onApply }),
    [columns, onApply]
  );
  const { canMoveColumn, moveColumn } = useColumnMove(columnSettings);
  const model = useMemo<FastTableToolbarModel>(
    () => ({
      locale,
      showColumnControls,
      canResetColumnWidths,
      onResetColumnWidths,
      columnSettings,
      refresh: onRefresh ? { onRefresh, isLoading } : undefined,
      selection,
    }),
    [
      locale,
      showColumnControls,
      canResetColumnWidths,
      onResetColumnWidths,
      columnSettings,
      onRefresh,
      isLoading,
      selection,
    ]
  );
  const enabled = model.showColumnControls || !!model.refresh || !!model.selection;
  const store = useFastTableToolbarStore();
  const hasExternalToolbar = useHasExternalToolbar();
  const ownerRef = useRef<FastTableToolbarOwner>(Symbol("fast-table-toolbar"));
  const owner = ownerRef.current;

  useLayoutEffect(() => {
    if (!store || !enabled) {
      return;
    }
    store.publishModel(owner, model);
  }, [store, enabled, model, owner]);

  useLayoutEffect(() => {
    if (!store || !enabled) {
      return;
    }
    return () => store.clearModel(owner);
  }, [store, enabled, owner]);

  return {
    inlineToolbar: enabled && !hasExternalToolbar ? model : null,
    canMoveColumn: showColumnControls ? canMoveColumn : undefined,
    moveColumn: showColumnControls ? moveColumn : undefined,
  };
}
