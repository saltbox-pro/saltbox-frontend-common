import type { OnChangeFn, RowSelectionState } from "@tanstack/react-table";
import { comparer } from "mobx";
import { useCallback, useLayoutEffect, useMemo, useState } from "react";

const toRowSelection = (selected: Record<string, unknown>): RowSelectionState =>
  Object.fromEntries(Object.keys(selected).map((id) => [id, true]));

export function usePageSelection<T extends object>(
  page: T[],
  getId: (item: T) => string,
  merge?: (current: T, incoming: T) => T
) {
  const [selected, setSelected] = useState<Record<string, T>>({});
  const pageById = useMemo(() => new Map(page.map((item) => [getId(item), item])), [page, getId]);

  const syncSelected = useCallback(
    (items: T[]) => {
      setSelected((previous) => {
        let next = previous;
        for (const item of items) {
          const id = getId(item);
          if (!Object.hasOwn(next, id) || next[id] === item) continue;
          const value = merge ? merge(next[id], item) : item;
          if (comparer.structural(next[id], value)) continue;
          if (next === previous) next = { ...previous };
          next[id] = value;
        }
        return next;
      });
    },
    [getId, merge]
  );

  useLayoutEffect(() => {
    syncSelected(page);
  }, [page, syncSelected]);

  const handleRowSelectionChange: OnChangeFn<RowSelectionState> = (updater) => {
    setSelected((previous) => {
      const flags = typeof updater === "function" ? updater(toRowSelection(previous)) : updater;
      const next: Record<string, T> = {};
      for (const id of Object.keys(flags)) {
        if (!flags[id]) continue;
        const item = Object.hasOwn(previous, id) ? previous[id] : pageById.get(id);
        if (item) next[id] = item;
      }
      return next;
    });
  };

  const clearSelection = useCallback(() => setSelected({}), []);
  const rowSelection = useMemo(() => toRowSelection(selected), [selected]);
  const selectedItems = useMemo(() => Object.values(selected), [selected]);

  return { rowSelection, selectedItems, handleRowSelectionChange, syncSelected, clearSelection };
}
