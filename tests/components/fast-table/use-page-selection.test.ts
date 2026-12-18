// @vitest-environment jsdom

import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { usePageSelection } from "../../../src/components/fast-table/hooks/use-page-selection";

afterEach(cleanup);

const running = { id: "first", status: "running" };
const finished = { ...running, status: "finished" };
const second = { id: "second", status: "running" };
const getId = (row: typeof running) => row.id;
const useSelection = (page: (typeof running)[]) => usePageSelection(page, getId);

it("keeps a selection when each render creates fresh row objects", () => {
  const { result, rerender } = renderHook(
    (page) => useSelection(page.map((item) => ({ ...item }))),
    {
      initialProps: [running],
    }
  );
  act(() => result.current.handleRowSelectionChange({ first: true }));
  rerender([running]);
  expect(result.current.selectedItems).toEqual([running]);
  rerender([finished]);
  rerender([second]);
  expect(result.current.selectedItems).toEqual([finished]);
});

it("keeps the refreshed status for bulk actions after leaving the page", () => {
  const { result, rerender } = renderHook(useSelection, { initialProps: [running] });
  act(() => result.current.handleRowSelectionChange({ first: true }));
  rerender([finished]);
  rerender([second]);
  expect(result.current.rowSelection).toEqual({ first: true });
  expect(result.current.selectedItems).toEqual([finished]);
});

it("preserves newer off-page events across late messages, refresh and other selections", () => {
  const merge = (current: typeof running, incoming: typeof running) =>
    current.status === "finished" ? current : incoming;
  const { result, rerender } = renderHook((page) => usePageSelection(page, getId, merge), {
    initialProps: [running],
  });
  act(() => result.current.handleRowSelectionChange({ first: true }));
  rerender([second]);
  act(() => result.current.syncSelected([finished, { ...running }]));
  rerender([running, second]);
  act(() => result.current.handleRowSelectionChange({ first: true, second: true }));
  expect(result.current.selectedItems).toEqual([finished, second]);
});

it("applies consecutive changes and only updates already selected items from events", () => {
  const { result } = renderHook(useSelection, { initialProps: [running, second] });
  act(() => {
    result.current.handleRowSelectionChange({ first: true });
    result.current.handleRowSelectionChange((prev) => ({ ...prev, second: true }));
  });
  expect(result.current.rowSelection).toEqual({ first: true, second: true });
  act(() => result.current.handleRowSelectionChange({ first: true, second: false }));
  act(() => result.current.syncSelected([finished, second]));
  expect(result.current.selectedItems).toEqual([finished]);
  act(() => result.current.clearSelection());
  expect(result.current.selectedItems).toEqual([]);
});
