// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { measureVirtualRowElement } from "../../../src/components/fast-table/utils/measure-virtual-row-element";
import { FAST_TABLE_EXPANDED_ROW_CLASS_NAME } from "../../../src/constants/dom-selectors";

describe("measureVirtualRowElement", () => {
  it("does not accumulate rounding errors across adjacent rows", () => {
    const body = document.createElement("tbody");
    const rows = Array.from({ length: 3 }, () => body.insertRow());
    const rowHeight = 40.59375;
    for (const row of rows) {
      row.getBoundingClientRect = () => new DOMRect(0, 0, 800, rowHeight);
    }

    const height = rows.reduce((sum, row) => sum + measureVirtualRowElement(row, undefined), 0);
    expect(height).toBe(rows.length * rowHeight);
  });

  it("preserves fractional heights when an observed row has an expanded section", () => {
    const body = document.createElement("tbody");
    const row = body.insertRow();
    const expanded = body.insertRow();
    expanded.className = FAST_TABLE_EXPANDED_ROW_CLASS_NAME;
    expanded.getBoundingClientRect = () => new DOMRect(0, 0, 800, 32.25);
    const entry: ResizeObserverEntry = {
      target: row,
      borderBoxSize: [{ inlineSize: 800, blockSize: 40.5 }],
      contentBoxSize: [],
      devicePixelContentBoxSize: [],
      contentRect: new DOMRect(),
    };

    expect(measureVirtualRowElement(row, entry)).toBe(72.75);
  });
});
