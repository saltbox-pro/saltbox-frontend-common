// @vitest-environment jsdom

import { type ColumnDef, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { usePublishFastTableToolbar } from "../../../src/components/fast-table/fast-table-toolbar/use-publish-fast-table-toolbar";

const name = { id: "name", header: "Name" };
const status = { id: "status", header: "Status" };
const columns = [name, status];
const options = {
  locale: {
    columnSettings: "Columns",
    columnSettingsApply: "Apply",
    resetColumnWidths: "Reset",
    refresh: "Refresh",
  },
  showColumnControls: true,
  canResetColumnWidths: false,
  onResetColumnWidths: vi.fn(),
};

function useToolbar({
  columns,
  onApply,
  hidden = false,
}: {
  columns: ColumnDef<unknown>[];
  onApply: () => void;
  hidden?: boolean;
}) {
  const table = useReactTable({
    data: [],
    columns,
    state: { columnVisibility: { status: !hidden } },
    getCoreRowModel: getCoreRowModel(),
  });
  return usePublishFastTableToolbar({ ...options, columns: table.getAllLeafColumns(), onApply });
}

describe("usePublishFastTableToolbar", () => {
  afterEach(cleanup);

  it("reuses settings and move handlers when only cell rendering changes", () => {
    const onApply = vi.fn();
    const { result, rerender } = renderHook(useToolbar, { initialProps: { columns, onApply } });
    const previous = result.current;

    rerender({ columns: [{ ...name, cell: () => "updated" }, status], onApply });

    expect(result.current.inlineToolbar?.columnSettings).toBe(
      previous.inlineToolbar?.columnSettings
    );
    expect(result.current.canMoveColumn).toBe(previous.canMoveColumn);
    expect(result.current.moveColumn).toBe(previous.moveColumn);
  });

  it("tracks visibility even when the column definitions stay the same", () => {
    const onApply = vi.fn();
    const { result, rerender } = renderHook(useToolbar, { initialProps: { columns, onApply } });

    expect(result.current.canMoveColumn?.("name", "right")).toBe(true);
    rerender({ columns, onApply, hidden: true });

    expect(result.current.inlineToolbar?.columnSettings?.items[1].visible).toBe(false);
    expect(result.current.canMoveColumn?.("name", "right")).toBe(false);
  });

  it("updates labels, order and the set of configurable columns", () => {
    const onApply = vi.fn();
    const { result, rerender } = renderHook(useToolbar, { initialProps: { columns, onApply } });
    const items = () => result.current.inlineToolbar?.columnSettings?.items;

    const renamed = { ...name, header: "Client" };
    rerender({ columns: [renamed, status], onApply });
    expect(items()?.[0].label).toBe("Client");
    rerender({ columns: [status, renamed], onApply });
    expect(items()?.map((item) => item.id)).toEqual(["status", "name"]);
    rerender({ columns: [status, { ...renamed, enableHiding: false }], onApply });
    expect(items()?.map((item) => item.id)).toEqual(["status"]);
  });

  it("applies moves with the latest callback even for identical settings", () => {
    const onApply = vi.fn();
    const nextApply = vi.fn();
    const { result, rerender } = renderHook(useToolbar, { initialProps: { columns, onApply } });

    rerender({ columns, onApply: nextApply });
    result.current.moveColumn?.("name", "right");

    expect(onApply).not.toHaveBeenCalled();
    expect(nextApply).toHaveBeenCalledWith({ order: ["status", "name"], hidden: [] });
    expect(result.current.inlineToolbar?.columnSettings?.onApply).toBe(nextApply);
  });
});
