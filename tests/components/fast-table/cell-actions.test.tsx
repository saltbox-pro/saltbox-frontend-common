// @vitest-environment jsdom

import { createColumnHelper } from "@tanstack/react-table";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { observable, runInAction } from "mobx";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FastTableListed } from "../../../src/components/fast-table/fast-table-listed/fast-table-listed";
import type { CellMeta } from "../../../src/components/fast-table/types";

type Row = { id: string };
const column = createColumnHelper<Row>();
const data = [{ id: "first" }, { id: "second" }];

function renderTable(meta: CellMeta<Row>, onRowClick?: () => void) {
  const view = render(
    <FastTableListed<Row>
      tableId="test-cell-actions"
      columns={[column.accessor("id", { header: "ID", meta })]}
      data={data}
      enableColumnSettings={false}
      hideFooter
      onRowClick={onRowClick}
    />
  );
  const cell = view.getByText("first").closest("td")!;
  const row = cell.closest("tr")!;
  return { view, cell, row };
}

afterEach(cleanup);

describe("FastTable cell actions", () => {
  it("does not render a neighbouring cell again on hover", () => {
    const renderNeighbour = vi.fn(() => "Neighbour");
    const view = render(
      <FastTableListed<Row>
        tableId="test-cell-actions-hover"
        columns={[
          column.accessor("id", { header: "ID", meta: { showCopy: true } }),
          column.display({ id: "other", header: "Other", cell: renderNeighbour }),
        ]}
        data={data}
        enableColumnSettings={false}
        hideFooter
      />
    );
    renderNeighbour.mockClear();
    const cell = view.getByText("first").closest("td")!;
    fireEvent.mouseEnter(cell);
    fireEvent.mouseLeave(cell);
    expect(renderNeighbour).not.toHaveBeenCalled();
  });

  it("mounts only the hovered cell's buttons and keeps action clicks separate from row clicks", () => {
    const onRowClick = vi.fn();
    const onClick = vi.fn();
    const { view, cell } = renderTable(
      { showCopy: true, actions: [{ icon: "+", title: "Filter", onClick }] },
      onRowClick
    );

    expect(view.container.querySelectorAll("tbody button")).toHaveLength(0);
    fireEvent.mouseEnter(cell);
    expect(view.container.querySelectorAll("tbody button")).toHaveLength(2);
    fireEvent.click(within(cell).getByTitle("Filter"));
    expect(onClick).toHaveBeenCalledWith("first", data[0], expect.anything());
    expect(onRowClick).not.toHaveBeenCalled();
    fireEvent.mouseLeave(cell);
    expect(view.container.querySelectorAll("tbody button")).toHaveLength(0);
    fireEvent.click(cell);
    expect(onRowClick).toHaveBeenCalledOnce();
  });

  it("keeps actions mounted while focus moves from the row to a button", () => {
    const onClick = vi.fn();
    const { row, cell } = renderTable({ actions: [{ icon: "+", title: "Filter", onClick }] });

    act(() => row.focus());
    const button = within(cell).getByTitle("Filter");
    act(() => button.focus());
    fireEvent.mouseLeave(cell);
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
    act(() => button.blur());
    expect(within(cell).queryByTitle("Filter")).toBeNull();
  });

  it("reacts to visibility, disabled state and presentation while hovered", () => {
    const state = observable({ visible: false, disabled: true });
    const { cell } = renderTable({
      actions: [
        {
          icon: "+",
          visible: () => state.visible,
          disabled: () => state.disabled,
          getPresentation: () => ({ title: state.disabled ? "Locked" : "Filter" }),
        },
      ],
    });

    fireEvent.mouseEnter(cell);
    expect(cell.querySelector(".cell-actions")).toBeNull();
    act(() =>
      runInAction(() => {
        state.visible = true;
      })
    );
    expect(within(cell).getByTitle<HTMLButtonElement>("Locked").disabled).toBe(true);
    act(() =>
      runInAction(() => {
        state.disabled = false;
      })
    );
    expect(within(cell).getByTitle<HTMLButtonElement>("Filter").disabled).toBe(false);
  });

  it("retains custom content and sizes, and creates the link with the correct target on hover", () => {
    const { cell } = renderTable({
      renderCopy: () => <button>Custom</button>,
      actions: [
        { icon: "!", title: "Large", buttonProps: { size: "large" } },
        { icon: "+", title: "Open", getHref: (_, row) => "/details/" + row.id, target: "_blank" },
      ],
    });
    const custom = within(cell).getByText("Custom");
    const large = within(cell).getByTitle("Large");
    expect(within(cell).queryByTitle("Open")).toBeNull();
    fireEvent.mouseEnter(cell);
    expect(within(cell).getByText("Custom")).toBe(custom);
    expect(within(cell).getByTitle("Large")).toBe(large);
    const link = within(cell).getByRole("link");
    expect(link.getAttribute("href")).toBe("/details/first");
    expect(link.getAttribute("target")).toBe("_blank");
  });
});
