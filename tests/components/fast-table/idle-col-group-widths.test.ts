import { describe, expect, it } from "vitest";

import {
  analyzeIdleColGroupWidths,
  resolveNormalizedIdleColWidth,
} from "../../../src/components/fast-table/utils/column";

describe("analyzeIdleColGroupWidths", () => {
  it("normalizes percentage widths that sum below 100", () => {
    expect(analyzeIdleColGroupWidths(["40%", "40%"])).toEqual({
      normalizePercentages: true,
      percentTotal: 80,
      idleDataCount: 2,
      hasNonPercentageWidths: false,
    });
  });

  it("skips normalization when percentages already fill the row", () => {
    expect(analyzeIdleColGroupWidths(["60%", "40%"])).toEqual({
      normalizePercentages: false,
      percentTotal: 100,
      idleDataCount: 2,
      hasNonPercentageWidths: false,
    });
  });

  it("marks mixed units as non-percentage widths", () => {
    expect(analyzeIdleColGroupWidths(["40%", 120])).toEqual({
      normalizePercentages: false,
      percentTotal: undefined,
      idleDataCount: 2,
      hasNonPercentageWidths: true,
    });
  });
});

describe("resolveNormalizedIdleColWidth", () => {
  it("scales a percentage against the idle total", () => {
    const analysis = analyzeIdleColGroupWidths(["40%", "40%"]);
    expect(resolveNormalizedIdleColWidth("40%", analysis)).toBe("50%");
  });

  it("returns the declared width when normalization is inactive", () => {
    const analysis = analyzeIdleColGroupWidths(["60%", "40%"]);
    expect(resolveNormalizedIdleColWidth("60%", analysis)).toBe("60%");
  });
});
