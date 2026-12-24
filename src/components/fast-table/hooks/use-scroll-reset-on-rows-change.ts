import { type RefObject, useLayoutEffect, useRef } from "react";

type UseScrollResetOnRowsChangeOptions<DataType> = {
  containerRef: RefObject<HTMLElement | null>;
  /** Rows currently shown by the table. A new array means new rows were displayed. */
  data: ReadonlyArray<DataType>;
  /** Keys that describe which rows are shown (page, sorting, filters, ...). Compared with Object.is. */
  keys: ReadonlyArray<unknown>;
  /** Rows for the requested keys are not displayed yet. */
  pending: boolean;
  /** The last request failed, so the displayed rows are stale. */
  failed: boolean;
  /** Make the container inert while rows are pending or stale. Defaults to true. */
  blockStaleRows?: boolean;
};

function hasSameKeys(a: ReadonlyArray<unknown>, b: ReadonlyArray<unknown>) {
  return a.length === b.length && a.every((key, index) => Object.is(key, b[index]));
}

/**
 * Resets vertical scroll of the table container once rows for changed keys are displayed.
 * While rows are pending, or when a changed request failed, the container is made inert
 * so stale rows cannot be interacted with.
 */
export function useScrollResetOnRowsChange<DataType>({
  containerRef,
  data,
  keys,
  pending,
  failed,
  blockStaleRows = true,
}: UseScrollResetOnRowsChangeOptions<DataType>) {
  const displayed = useRef({ data, keys });

  useLayoutEffect(() => {
    const previous = displayed.current;
    const changed = !hasSameKeys(previous.keys, keys);
    const container = containerRef.current;
    // После ошибки перехода пагинатор уже новый, а строки ещё от предыдущей выборки.
    const staleRows = failed && changed && data.length > 0;
    if (blockStaleRows) container?.toggleAttribute("inert", pending || staleRows);
    if (pending || failed || previous.data === data) return;

    displayed.current = { data, keys };
    if (changed && container) container.scrollTop = 0;
  }, [blockStaleRows, containerRef, data, keys, pending, failed]);
}
