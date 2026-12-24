// @vitest-environment jsdom
import { createColumnHelper } from "@tanstack/react-table";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createSelectColumn } from "../../../src/components/fast-table/column-presets/select-column";
import {
  FastTableListed,
  type FastTableListedProps,
} from "../../../src/components/fast-table/fast-table-listed/fast-table-listed";
import type { LoadSource } from "../../../src/error-handling/create-loader";

afterEach(cleanup);

type Row = { id: string; children?: Row[] };

const columnHelper = createColumnHelper<Row>();
const columns = [columnHelper.accessor("id", { header: "ID" })];
const renderListed = (props: Partial<FastTableListedProps<Row>>) =>
  render(
    <FastTableListed<Row>
      tableId="test-fast-table-listed"
      columns={columns}
      data={[]}
      enableColumnSettings={false}
      hideFooter
      {...props}
    />
  );

const getBodyRowClassNames = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("tbody tr")).map((row) => row.className);

describe("FastTableListed states", () => {
  it("labels the table and identifies the current row by ID", () => {
    const view = renderListed({
      data: [{ id: "a" }, { id: "b" }],
      getRowId: (row) => row.id,
      activeRowId: "b",
      tableAria: { "aria-label": "Preview", "aria-live": "polite" },
    });

    expect(view.getByRole("table", { name: "Preview" }).getAttribute("aria-live")).toBe("polite");
    expect(view.getByRole("row", { current: true }).textContent).toBe("b");
  });

  it("hides default columns in both headers and rows", () => {
    const { container } = renderListed({
      columns: [
        ...columns,
        columnHelper.display({ id: "technical", header: "Technical", cell: () => "Hidden value" }),
      ],
      defaultHiddenColumnIds: ["technical"],
      data: [{ id: "job-1" }],
    });

    expect(container.textContent).toContain("job-1");
    expect(container.querySelectorAll("thead th")).toHaveLength(1);
    expect(container.textContent).not.toContain("Technical");
    expect(container.textContent).not.toContain("Hidden value");
  });

  it("shows the spinner over an empty table while it is loading", async () => {
    const { container } = renderListed({ isEmpty: true, isLoading: true });

    await waitFor(() =>
      expect(container.querySelector(".fast-table-spinner.ant-spin-spinning")).not.toBeNull()
    );
    expect(getBodyRowClassNames(container)).toEqual(["loading-state-row"]);
    expect(container.querySelector(".fast-table.loading")).not.toBeNull();
  });

  it("keeps the displayed rows unstretched while they are refreshed", () => {
    const { container } = renderListed({ data: [{ id: "job-1" }], isLoading: true });

    expect(getBodyRowClassNames(container)).not.toContain("loading-state-row");
    expect(container.querySelector(".fast-table.loading")).toBeNull();
  });

  it("shows the empty state once loading is finished", () => {
    const { container } = renderListed({ isEmpty: true, isLoading: false });

    expect(getBodyRowClassNames(container)).toEqual(["empty-state-row"]);
  });

  it("keeps the default loader and headers when options are not set", () => {
    const { container } = renderListed({ isEmpty: true, isLoading: true });

    expect(container.querySelector(".fast-table.fast-table-compact-loader")).toBeNull();
    expect(container.querySelector("table.fast-table-wrap-headers")).toBeNull();
  });

  it("applies compact loader and header wrapping when enabled", () => {
    const { container } = renderListed({
      isEmpty: true,
      isLoading: true,
      compactLoader: true,
      wrapHeaders: true,
    });

    expect(container.querySelector(".fast-table.fast-table-compact-loader")).not.toBeNull();
    expect(container.querySelector("table.fast-table-wrap-headers")).not.toBeNull();
  });
});

describe("FastTableListed scroll position", () => {
  const rows = [{ id: "job-1" }];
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

  function renderPage(options: Partial<FastTableListedProps<Row>> = {}) {
    const page = (changes: Partial<FastTableListedProps<Row>> = {}) => (
      <FastTableListed<Row>
        tableId="test-fast-table-listed"
        columns={columns}
        data={rows}
        enableColumnSettings={false}
        hideFooter
        scrollResetKey="page-1"
        {...options}
        {...changes}
      />
    );
    const view = render(page());
    const wrapper = view.getByRole("table").parentElement;
    if (!wrapper) throw new Error("Missing table wrapper");
    wrapper.scrollTop = 500;
    wrapper.scrollLeft = 120;
    const update = (changes: Partial<FastTableListedProps<Row>>) => view.rerender(page(changes));
    return { view, wrapper, update };
  }

  it("resets only vertical scroll after rows for a new key are displayed", () => {
    const { view, wrapper, update } = renderPage();
    update({ scrollResetKey: "page-2", isLoading: true });
    expect(wrapper.scrollTop).toBe(500);
    update({ scrollResetKey: "page-2", data: nextRows });
    expect(view.getByText("job-2")).toBeTruthy();
    expect(wrapper.scrollTop).toBe(0);
    expect(wrapper.scrollLeft).toBe(120);
  });

  it.each([
    { name: "without a key", options: { scrollResetKey: undefined }, changes: {} },
    { name: "with the same key", options: {}, changes: { scrollResetKey: "page-1" } },
  ])("preserves scroll on data updates $name", ({ options, changes }) => {
    const { wrapper, update } = renderPage(options);
    update({ ...changes, data: nextRows });
    expect(wrapper.scrollTop).toBe(500);
  });

  it("does not block rows while loading or after a failed request", () => {
    const { wrapper, update } = renderPage();
    update({ scrollResetKey: "page-2", isLoading: true });
    expect(wrapper.hasAttribute("inert")).toBe(false);
    update({ scrollResetKey: "page-2", loader: failed, data: [...rows] });
    expect(wrapper.hasAttribute("inert")).toBe(false);
  });

  it("keeps the previous rows in place on error and resets on successful retry", () => {
    const { wrapper, update } = renderPage();
    update({ scrollResetKey: "page-2", isLoading: true });
    update({ scrollResetKey: "page-2", loader: failed, data: [...rows] });
    expect(wrapper.scrollTop).toBe(500);
    update({ scrollResetKey: "page-2", isLoading: true });
    update({ scrollResetKey: "page-2", data: nextRows });
    expect(wrapper.scrollTop).toBe(0);
  });
});

describe("FastTableListed tree lines", () => {
  const tree = {
    data: [
      {
        id: "root",
        children: [
          { id: "a", children: [{ id: "a1" }] },
          { id: "b", children: [{ id: "b1" }] },
        ],
      },
      { id: "single" },
    ],
    getRowId: (row: Row) => row.id,
    getSubRows: (row: Row) => row.children,
    forceExpandAll: true,
  };

  it("updates the virtual window without updating the table during a child render", () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    const height = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(300);
    const error = vi.spyOn(console, "error");
    try {
      const view = renderListed({
        ...tree,
        useVirtualScroll: true,
        keepFirstRowMounted: true,
        activeRowId: "a1",
      });
      expect(view.getByRole("row", { current: true }).textContent).toContain("a1");
      const [contextRow] = view.container.querySelectorAll("tbody tr");
      expect(contextRow.className).toContain("fast-table-context-row");
      expect(contextRow.textContent).toContain("root");
      const button = view.getByText("a").closest("td")?.querySelector("button");
      if (!button) throw new Error("Missing expander");
      fireEvent.click(button);
      expect(view.queryByText("a1")).toBeNull();
      expect(view.getByText("root")).toBeTruthy();
      expect(
        error.mock.calls.some(([message]) => String(message).includes("Cannot update a component"))
      ).toBe(false);
    } finally {
      error.mockRestore();
      height.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it("keeps tree lines optional and limited to the inline expander", () => {
    const view = renderListed(tree);
    expect(view.getByText("a1")).toBeTruthy();
    expect(view.container.querySelector("[data-tree-lines]")).toBeNull();
    view.unmount();
    const custom = renderListed({ ...tree, showTreeLines: true, showTreeExpander: false });
    expect(custom.container.querySelector("[data-tree-lines]")).toBeNull();
  });

  it("connects only siblings in the same tree and skips the selection column", () => {
    const view = renderListed({
      ...tree,
      showTreeLines: true,
      columns: [createSelectColumn<Row>(), ...columns],
    });
    const cell = (id: string) => view.getByText(id).closest("td");
    expect(view.container.querySelector("tbody td:first-child[data-tree-lines]")).toBeNull();
    expect(cell("root")?.querySelector(".fast-table-tree-stem")).not.toBeNull();
    expect(cell("single")?.querySelector(".fast-table-tree-lines")).toBeNull();
    expect(cell("a")?.querySelector(".fast-table-tree-branch[data-last]")).toBeNull();
    expect(cell("a1")?.querySelectorAll(".fast-table-tree-guide")).toHaveLength(1);
    expect(cell("b")?.querySelector(".fast-table-tree-branch[data-last]")).not.toBeNull();
    expect(cell("b1")?.querySelector(".fast-table-tree-guide")).toBeNull();
  });

  it("ends branches in sorted display order and removes the stem on collapse", () => {
    const view = renderListed({
      ...tree,
      showTreeLines: true,
      sorting: [{ id: "id", desc: true }],
    });
    const branch = view.getByText("b").closest("td");
    expect(branch?.querySelector(".fast-table-tree-stem")).not.toBeNull();
    expect(
      view.getByText("b1").closest("td")?.querySelectorAll(".fast-table-tree-guide")
    ).toHaveLength(1);
    expect(
      view.getByText("a").closest("td")?.querySelector(".fast-table-tree-branch[data-last]")
    ).not.toBeNull();
    const button = branch?.querySelector("button");
    if (!button) throw new Error("Missing expander");
    fireEvent.click(button);
    expect(view.queryByText("b1")).toBeNull();
    expect(branch?.querySelector(".fast-table-tree-stem")).toBeNull();
    expect(branch?.querySelector(".fast-table-tree-branch")).not.toBeNull();
  });
});

describe("FastTableListed selection", () => {
  it.each([
    { select: true, override: undefined, handler: true, enabled: true },
    { select: true, override: false, handler: true, enabled: false },
    { select: false, override: undefined, handler: true, enabled: false },
    { select: false, override: true, handler: true, enabled: true },
    { select: true, override: undefined, handler: false, enabled: false },
    { select: true, override: true, handler: false, enabled: false },
  ])(
    "select=$select override=$override handler=$handler",
    ({ select, override, handler, enabled }) => {
      const onRowClick = vi.fn();
      const onRowSelectionChange = vi.fn();
      const view = renderListed({
        data: [{ id: "job-1" }],
        columns: select ? [createSelectColumn<Row>(), ...columns] : columns,
        onRowClick,
        rowSelection: { "0": true },
        onRowSelectionChange: handler ? onRowSelectionChange : undefined,
        enableRowSelectionShortcuts: override,
      });

      expect(!!view.queryByRole("status")).toBe(select && handler);
      fireEvent.click(view.getByText("job-1"), { metaKey: true });
      expect(onRowSelectionChange).toHaveBeenCalledTimes(enabled ? 1 : 0);
      expect(onRowClick).toHaveBeenCalledTimes(enabled ? 0 : 1);
    }
  );

  it("can hide the summary without disabling shortcuts or adding an empty toolbar", () => {
    const onRowSelectionChange = vi.fn();
    const view = renderListed({
      data: [{ id: "job-1" }],
      columns: [createSelectColumn<Row>(), ...columns],
      rowSelection: { "0": true },
      onRowSelectionChange,
      showSelectionSummary: false,
    });

    expect(view.queryByRole("status")).toBeNull();
    expect(view.container.querySelector(".fast-table-toolbar-inline")).toBeNull();
    const row = view.getAllByRole("checkbox")[1];
    row.focus();
    fireEvent.keyDown(row, { key: "Escape" });
    expect(onRowSelectionChange).not.toHaveBeenCalled();
    fireEvent.click(view.getByText("job-1"), { ctrlKey: true });
    expect(onRowSelectionChange).toHaveBeenCalledTimes(1);
  });
});
