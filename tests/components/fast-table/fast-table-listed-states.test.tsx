// @vitest-environment jsdom
import { createColumnHelper } from "@tanstack/react-table";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createSelectColumn } from "../../../src/components/fast-table/column-presets/select-column";
import {
  FastTableListed,
  type FastTableListedProps,
} from "../../../src/components/fast-table/fast-table-listed/fast-table-listed";

afterEach(cleanup);

type Row = { id: string };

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

  it("shows only the loading row while an empty table is loading", () => {
    const { container } = renderListed({ isEmpty: true, isLoading: true });

    expect(getBodyRowClassNames(container)).toEqual(["loading-state-row"]);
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
