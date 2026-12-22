// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { centerVirtualRow } from "../../../src/components/fast-table/utils/center-virtual-row";

function createVirtualizer(scrollHeight = 2000) {
  const scrollElement = document.createElement("div");
  Object.defineProperties(scrollElement, {
    scrollHeight: { value: scrollHeight },
    clientHeight: { value: 300 },
  });
  const getOffsetForIndex = vi.fn((index: number) => [index * 40, "center"] as const);
  const scrollToOffset = vi.fn((offset: number) => {
    scrollElement.scrollTop = offset;
  });
  return { scrollElement, getOffsetForIndex, scrollToOffset };
}

describe("centerVirtualRow", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("skips scrolling when all rows fit in the viewport", () => {
    vi.useFakeTimers();
    const virtualizer = createVirtualizer(300);
    centerVirtualRow(virtualizer, 2);
    vi.advanceTimersToNextFrame();
    expect(virtualizer.scrollToOffset).not.toHaveBeenCalled();
  });

  it("follows late measurements of wrapped rows and stops when the offset settles", () => {
    vi.useFakeTimers();
    const virtualizer = createVirtualizer(3000);
    const row = document.createElement("tr");
    row.dataset.index = "38";
    virtualizer.scrollElement.append(row);
    centerVirtualRow(virtualizer, 38);
    vi.advanceTimersToNextFrame();
    virtualizer.getOffsetForIndex.mockReturnValue([1790, "center"]);
    vi.advanceTimersToNextFrame();
    virtualizer.getOffsetForIndex.mockReturnValue([1850, "center"]);
    vi.advanceTimersByTime(60);

    expect(virtualizer.scrollElement.scrollTop).toBe(1850);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("leaves manual scrolling alone while measurements are pending", () => {
    vi.useFakeTimers();
    const virtualizer = createVirtualizer();
    centerVirtualRow(virtualizer, 10);
    virtualizer.scrollElement.dispatchEvent(new WheelEvent("wheel"));
    virtualizer.scrollElement.scrollTop = 90;
    vi.advanceTimersByTime(500);

    expect(virtualizer.scrollElement.scrollTop).toBe(90);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("corrects only the latest target after measuring the newly visible rows", () => {
    vi.useFakeTimers();
    const virtualizer = createVirtualizer();
    const cleanup = centerVirtualRow(virtualizer, 4);
    cleanup?.();
    centerVirtualRow(virtualizer, 10);
    virtualizer.getOffsetForIndex.mockImplementation((index) => [index * 40 + 5, "center"]);
    vi.advanceTimersToNextFrame();

    expect(virtualizer.getOffsetForIndex).toHaveBeenLastCalledWith(10, "center");
    expect(virtualizer.scrollToOffset.mock.calls).toEqual([[160], [400], [405]]);
  });
});
