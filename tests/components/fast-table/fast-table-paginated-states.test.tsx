// @vitest-environment jsdom
import { createColumnHelper } from "@tanstack/react-table";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { createSelectColumn } from "../../../src/components/fast-table/column-presets/select-column";
import {
  FastTablePaginated,
  type FastTablePaginatedProps,
} from "../../../src/components/fast-table/fast-table-paginated/fast-table-paginated";
import type { LoadSource } from "../../../src/error-handling/create-loader";

beforeAll(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
});

afterEach(cleanup);

type Row = { id: string };

const columnHelper = createColumnHelper<Row>();
const columns = [columnHelper.accessor("id", { header: "ID" })];

const props = {
  tableId: "test-fast-table-paginated",
  columns,
  data: [{ id: "job-1" }],
  pagination: { pageIndex: 0, pageSize: 50 },
  sorting: [{ id: "id", desc: false }],
  onLazyLoad: vi.fn(),
  enableColumnSettings: false,
};

describe("FastTablePaginated states", () => {
  it("updates the sort indicator and uses the latest handler with unchanged text headers", () => {
    const view = render(<FastTablePaginated {...props} />);
    const header = () => view.getByRole("columnheader");
    expect(header().querySelector(".sort-icon-up.active")).not.toBeNull();

    const onLazyLoad = vi.fn();
    const descending = [{ id: "id", desc: true }];
    view.rerender(<FastTablePaginated {...props} sorting={descending} />);
    expect(header().querySelector(".sort-icon-down.active")).not.toBeNull();
    view.rerender(<FastTablePaginated {...props} sorting={descending} onLazyLoad={onLazyLoad} />);
    fireEvent.click(view.getByText("ID"));
    expect(onLazyLoad).toHaveBeenCalledWith(props.pagination, []);

    view.rerender(<FastTablePaginated {...props} sorting={[]} />);
    expect(header().querySelector(".sort-icon.active")).toBeNull();
  });

  it("updates a page checkbox next to a text header when row selection changes", () => {
    const mixedColumns = [createSelectColumn<Row>("page"), ...columns];
    const page = {
      ...props,
      columns: mixedColumns,
      data: [{ id: "a" }, { id: "b" }],
      getRowId: (row: Row) => row.id,
      onRowSelectionChange: vi.fn(),
    };
    const view = render(<FastTablePaginated {...page} rowSelection={{}} />);
    const checkbox = () => {
      const [header] = view.getAllByRole("checkbox");
      if (!(header instanceof HTMLInputElement)) throw new Error("Missing header checkbox");
      return header;
    };
    expect(checkbox().checked).toBe(false);
    view.rerender(<FastTablePaginated {...page} rowSelection={{ a: true }} />);
    expect(checkbox().indeterminate).toBe(true);
    view.rerender(<FastTablePaginated {...page} rowSelection={{ a: true, b: true }} />);
    expect(checkbox().indeterminate).toBe(false);
    expect(checkbox().checked).toBe(true);
  });

  it("hides default columns in both headers and rows", () => {
    const { container } = render(
      <FastTablePaginated<Row>
        {...props}
        enableColumnSettings
        columns={[
          ...columns,
          columnHelper.display({
            id: "technical",
            header: "Technical",
            cell: () => "Hidden value",
          }),
        ]}
        defaultHiddenColumnIds={["technical"]}
      />
    );

    expect(container.textContent).toContain("job-1");
    expect(container.querySelectorAll("thead th")).toHaveLength(1);
    expect(container.textContent).not.toContain("Technical");
    expect(container.textContent).not.toContain("Hidden value");
  });

  it("does not show the empty state while an empty table is loading", () => {
    const { container } = render(<FastTablePaginated {...props} data={[]} isLoading />);

    expect(container.querySelector("table")).not.toBeNull();
    expect(container.querySelector(".empty-state-row")).toBeNull();
  });

  it("shows the empty state once loading is finished", () => {
    const { container } = render(<FastTablePaginated {...props} data={[]} />);

    expect(container.querySelector(".empty-state-row")).not.toBeNull();
  });
});

describe("FastTablePaginated scroll position", () => {
  const secondPage = { pagination: { pageIndex: 1, pageSize: 50 } };
  const nextRows = [{ id: "job-2" }];
  const failed: LoadSource = {
    status: "error",
    isLoading: false,
    isInitialLoad: false,
    error: { status: 500, kind: "server", raw: null },
    bind: vi.fn(),
    unbind: vi.fn(),
    retry: vi.fn(),
  };

  function renderPage(options: Partial<FastTablePaginatedProps<Row>> = {}) {
    const page = (changes: Partial<FastTablePaginatedProps<Row>> = {}) => (
      <FastTablePaginated {...props} {...options} {...changes} />
    );
    const view = render(page());
    const wrapper = view.getByRole("table").parentElement;
    wrapper.scrollTop = 500;
    wrapper.scrollLeft = 120;
    const update = (changes: Partial<FastTablePaginatedProps<Row>>) => view.rerender(page(changes));
    return { view, wrapper, update };
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    { name: "page", ...secondPage },
    { name: "page size", pagination: { pageIndex: 0, pageSize: 10 } },
    { name: "sort direction", sorting: [{ id: "id", desc: true }] },
    { name: "cleared sorting", sorting: [] },
    { name: "applied filter", scrollResetKey: "accepted" },
  ])("resets only vertical scroll on a change of $name", ({ name, ...change }) => {
    const { view, wrapper, update } = renderPage();
    update(change);
    expect(wrapper.scrollTop).toBe(500);
    update({ ...change, data: nextRows });
    expect(view.getByText("job-2")).toBeTruthy();
    expect(wrapper.scrollTop).toBe(0);
    expect(wrapper.scrollLeft).toBe(120);
  });

  it.each([
    { name: "refresh", change: {}, top: 500 },
    { name: "page change", change: secondPage, top: 0 },
  ])("blocks stale rows until the minimum loading time elapses on $name", ({ change, top }) => {
    vi.useFakeTimers();
    const minDuration = 125;
    const responseTime = 50;
    const onRowSelectionChange = vi.fn();
    const { view, wrapper, update } = renderPage({
      columns: [createSelectColumn<Row>("page"), ...columns],
      onRowSelectionChange,
    });

    update({ ...change, isLoading: true });
    act(() => {
      vi.advanceTimersByTime(responseTime);
    });
    expect(wrapper.scrollTop).toBe(500);
    update({ ...change, data: nextRows });
    act(() => {
      vi.advanceTimersByTime(minDuration - responseTime - 1);
    });
    expect(view.getByText("job-1")).toBeTruthy();
    expect(wrapper.scrollTop).toBe(500);
    expect(wrapper.hasAttribute("inert")).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(view.getByText("job-2")).toBeTruthy();
    expect(wrapper.scrollTop).toBe(top);
    expect(wrapper.hasAttribute("inert")).toBe(false);
    fireEvent.click(view.getAllByRole("checkbox")[1]);
    expect(onRowSelectionChange).toHaveBeenCalledOnce();
  });

  it.each(["during", "after"])("resets on local page changes %s a failed refresh", (when) => {
    const { view, wrapper, update } = renderPage({ paginationMode: "local" });
    update({ isLoading: true });
    const next = { ...secondPage, data: nextRows };
    update(when === "during" ? { ...next, isLoading: true } : { loader: failed });
    expect(wrapper.scrollTop).toBe(500);

    update({ ...next, loader: failed });
    expect(view.getByText("job-2")).toBeTruthy();
    expect(wrapper.scrollTop).toBe(0);
    expect(wrapper.scrollLeft).toBe(120);
    wrapper.scrollTop = 300;
    update({ loader: failed });
    expect(view.getByText("job-1")).toBeTruthy();
    expect(wrapper.scrollTop).toBe(0);
  });

  it("keeps retry accessible when the initial request fails after filters are applied", () => {
    const { view, update } = renderPage({ data: [] });
    const loader = { ...failed, isInitialLoad: true, retry: vi.fn() };
    update({ loader, scrollResetKey: {} });

    const retry = view.getByRole("button", { name: /retry/i });
    expect(retry.closest("[inert]")).toBeNull();
    fireEvent.click(retry);
    expect(loader.retry).toHaveBeenCalledOnce();
  });

  it("keeps the previous page in place on error and resets on successful retry", () => {
    const { wrapper, update } = renderPage();
    update({ ...secondPage, isLoading: true });
    update({ ...secondPage, loader: failed, data: [...props.data] });
    expect(wrapper.scrollTop).toBe(500);
    expect(wrapper.hasAttribute("inert")).toBe(true);
    update({ ...secondPage, isLoading: true });
    update({ ...secondPage, data: nextRows });
    expect(wrapper.scrollTop).toBe(0);
    expect(wrapper.hasAttribute("inert")).toBe(false);
  });

  it("allows the displayed rows after failed refresh but blocks them under a different filter", () => {
    const { wrapper, update } = renderPage();
    update({ loader: failed });
    expect(wrapper.hasAttribute("inert")).toBe(false);
    update({ loader: failed, scrollResetKey: "accepted" });
    expect(wrapper.hasAttribute("inert")).toBe(true);
    update({ loader: failed });
    expect(wrapper.hasAttribute("inert")).toBe(false);
  });

  it("keeps the position when the user returns to the displayed page before loading ends", () => {
    const { wrapper, update } = renderPage();
    update({ ...secondPage, isLoading: true });
    update({ data: [...props.data] });
    expect(wrapper.scrollTop).toBe(500);
  });

  it("preserves scroll on refresh and selection with equivalent pagination and sorting", () => {
    const { wrapper, update } = renderPage();
    update({
      data: nextRows,
      pagination: { ...props.pagination },
      sorting: [{ ...props.sorting[0] }],
      rowSelection: { "job-2": true },
    });
    expect(wrapper.scrollTop).toBe(500);
    expect(wrapper.scrollLeft).toBe(120);
  });
});

it("selects by Ctrl+click, keeps selection on Escape and preserves plain clicks", () => {
  const onRowClick = vi.fn();
  const onRowSelectionChange = vi.fn();
  const view = render(
    <FastTablePaginated<Row>
      {...props}
      columns={[createSelectColumn<Row>("page"), ...columns]}
      getRowId={(row) => row.id}
      rowSelection={{ other: true }}
      onRowSelectionChange={onRowSelectionChange}
      onRowClick={onRowClick}
    />
  );
  const cell = view.getByText("job-1");
  fireEvent.pointerDown(cell);
  expect(fireEvent.mouseDown(cell, { ctrlKey: true })).toBe(false);
  expect(fireEvent.mouseDown(view.getAllByRole("checkbox")[1], { ctrlKey: true })).toBe(true);
  fireEvent.click(cell, { ctrlKey: true });
  expect(onRowClick).not.toHaveBeenCalled();
  expect(onRowSelectionChange.mock.calls[0][0]({ other: true })).toEqual({
    other: true,
    "job-1": true,
  });
  fireEvent.keyDown(cell, { key: "Escape" });
  expect(onRowSelectionChange).toHaveBeenCalledTimes(1);
  fireEvent.click(cell);
  expect(onRowClick).toHaveBeenCalledTimes(1);
});
