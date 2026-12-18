// @vitest-environment jsdom
import type { RowSelectionState } from "@tanstack/react-table";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";

import { createSelectColumn } from "../../../src/components/fast-table/column-presets/select-column";
import { FastTable } from "../../../src/components/fast-table/fast-table";
import { AppLanguage } from "../../../src/interfaces/locales";
import { SaltboxLocaleProvider } from "../../../src/providers/saltbox-locale-provider";

const columns = [createSelectColumn<string>("page")];
const data = ["a", "b"];

beforeAll(() => {
  window.matchMedia = vi.fn().mockImplementation(() => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
});

afterEach(cleanup);

function SelectionTable() {
  const [selection, setSelection] = useState<RowSelectionState>({ other: true, b: false });
  return (
    <FastTable.Provider>
      <div role="toolbar">
        <FastTable.Toolbar>
          <span>Filter</span>
        </FastTable.Toolbar>
      </div>
      <FastTable.Paginated
        tableId="test-page-selection"
        columns={columns}
        data={data}
        getRowId={(id) => id}
        rowSelection={selection}
        onRowSelectionChange={setSelection}
        pagination={{ pageIndex: 0, pageSize: 2 }}
        onLazyLoad={vi.fn()}
      />
    </FastTable.Provider>
  );
}

it("limits the header state and toggles to the current page", () => {
  const view = render(
    <SaltboxLocaleProvider locale={AppLanguage.EN}>
      <SelectionTable />
    </SaltboxLocaleProvider>
  );
  const [header, first] = view.getAllByRole("checkbox");
  if (!(header instanceof HTMLInputElement)) throw new Error("Missing header checkbox");
  const toolbar = within(view.getByRole("toolbar"));
  expect(toolbar.getByText("Filter")).toBeTruthy();
  expect(view.getAllByRole("status")).toHaveLength(1);
  const summary = within(toolbar.getByRole("status"));
  expect(summary.getByText("Selected")).toBeTruthy();
  expect(summary.getByText("On this page")).toBeTruthy();
  expect(summary.getByText("1")).toBeTruthy();
  expect(summary.getByText("0")).toBeTruthy();
  expect(header.indeterminate).toBe(false);
  expect(header.checked).toBe(false);
  fireEvent.click(first);
  expect(header.indeterminate).toBe(true);
  fireEvent.click(header);
  expect(header.checked).toBe(true);
  expect(header.indeterminate).toBe(false);
  expect(summary.getByTitle("3")).toBeTruthy();
  expect(summary.getByTitle("2")).toBeTruthy();
  fireEvent.click(header);
  expect(summary.getByTitle("1")).toBeTruthy();
  expect(summary.getByTitle("0")).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Clear selection" }));
  expect(view.queryByRole("status")).toBeNull();
  expect(view.queryByRole("button", { name: "Clear selection" })).toBeNull();
});

it("shows exact counts above 99 for both the full selection and the current page", () => {
  const page = Array.from({ length: 100 }, (_, i) => ({ id: String(i) }));
  const rowSelection = Object.fromEntries(page.map(({ id }) => [id, true]));
  const view = render(
    <SaltboxLocaleProvider locale={AppLanguage.RU}>
      <FastTable.Listed
        tableId="test-inline-selection"
        columns={[createSelectColumn<{ id: string }>()]}
        data={page}
        getRowId={(row) => row.id}
        enableColumnSettings={false}
        enableRowSelectionShortcuts={false}
        rowSelection={{ ...rowSelection, other: true }}
        onRowSelectionChange={vi.fn()}
      />
    </SaltboxLocaleProvider>
  );
  expect(view.getByRole("status").textContent).toMatch(/^Выбрано\s*101\s*На странице\s*100$/);
  expect(view.getByRole("button", { name: "Снять выделение" })).toBeTruthy();
});
