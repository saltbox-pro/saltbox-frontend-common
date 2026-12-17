// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { InfoDrawer } from "../../../src/components/drawers/info-drawer";
import { useDrawerResize } from "../../../src/components/drawers/info-drawer/hooks/use-drawer-resize";
import {
  getDrawerWidthPx,
  setDrawerWidthPx,
} from "../../../src/components/drawers/info-drawer/settings/drawer-width-settings";
import { InfoDrawerResizeSplitter } from "../../../src/components/drawers/info-drawer/ui/info-drawer-resize-splitter";
import { useViewportWidth } from "../../../src/hooks/useViewportWidth";
import { resetUserSettingsStore } from "../../../src/store/user-settings-store";

const options = {
  drawerId: "test",
  width: 1320,
  minWidth: 500,
  enabled: true,
  open: true,
} as const;

function Panel({ placement, maxWidth }: { placement: "left" | "right"; maxWidth?: number }) {
  const { splitterProps } = useDrawerResize({ ...options, placement, maxWidth });
  return (
    splitterProps && <InfoDrawerResizeSplitter {...splitterProps}>Content</InfoDrawerResizeSplitter>
  );
}

afterEach(() => {
  cleanup();
  resetUserSettingsStore();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each(["left", "right"] as const)(
  "keeps the %s drawer width when the viewport changes",
  (placement) => {
    const panel = (maxWidth?: number) => <Panel placement={placement} maxWidth={maxWidth} />;
    vi.stubGlobal("innerWidth", 1920);
    const { container, rerender } = render(panel());
    const sizes = () =>
      Array.from(
        container.querySelectorAll<HTMLElement>(".ant-splitter-panel"),
        (node) => node.style.flexBasis
      );
    expect(sizes()).toEqual(placement === "right" ? ["600px", "1320px"] : ["1320px", "600px"]);
    vi.stubGlobal("innerWidth", 1550);
    fireEvent(window, new Event("resize"));
    expect(sizes()).toEqual(placement === "right" ? ["230px", "1320px"] : ["1320px", "230px"]);
    vi.stubGlobal("innerWidth", 1280);
    fireEvent(window, new Event("resize"));
    rerender(panel(1184));
    expect(sizes()).toEqual(placement === "right" ? ["96px", "1184px"] : ["1184px", "96px"]);
    rerender(panel());
    expect(sizes()).toEqual(placement === "right" ? ["0px", "1280px"] : ["1280px", "0px"]);
  }
);

it("discards a drag against the limit without replacing the preferred width", () => {
  vi.stubGlobal("innerWidth", 1100);
  const { result, rerender } = renderHook(
    (maxWidth: number) => useDrawerResize({ ...options, placement: "right", maxWidth }),
    { initialProps: 1004 }
  );
  expect(result.current.drawerWidth).toBe(1004);
  act(() => result.current.splitterProps?.onResize(1004));
  act(() => result.current.splitterProps?.onResizeEnd(1004));
  vi.stubGlobal("innerWidth", 1920);
  rerender(1824);
  expect(result.current.drawerWidth).toBe(1320);
});

it("shares one window listener across consumers until the last one closes", () => {
  const add = vi.spyOn(window, "addEventListener");
  const remove = vi.spyOn(window, "removeEventListener");
  const first = renderHook(() => useViewportWidth());
  const second = renderHook(
    (open: boolean) => useDrawerResize({ ...options, placement: "right", open }),
    { initialProps: true }
  );
  const resizeCalls = add.mock.calls.filter(([type]) => type === "resize");
  expect(resizeCalls).toHaveLength(1);
  const listener = resizeCalls[0][1];

  first.unmount();
  expect(remove).not.toHaveBeenCalledWith("resize", listener);
  vi.stubGlobal("innerWidth", 880);
  fireEvent(window, new Event("resize"));
  expect(second.result.current.drawerWidth).toBe(880);
  second.rerender(false);
  expect(remove).toHaveBeenCalledWith("resize", listener);
});

it("persists a completed drag and restores the preferred width after a narrow viewport", () => {
  vi.stubGlobal("innerWidth", 1600);
  const useSize = () => useDrawerResize({ ...options, placement: "right" });
  const first = renderHook(useSize);
  act(() => first.result.current.splitterProps?.onResize(940));
  expect(first.result.current.drawerWidth).toBe(940);
  expect(getDrawerWidthPx(options.drawerId)).toBeUndefined();
  act(() => first.result.current.splitterProps?.onResizeEnd(940));
  expect(getDrawerWidthPx(options.drawerId)).toBe(940);
  first.unmount();

  vi.stubGlobal("innerWidth", 720);
  const reopened = renderHook(useSize);
  expect(reopened.result.current.drawerWidth).toBe(720);
  expect(getDrawerWidthPx(options.drawerId)).toBe(940);
  vi.stubGlobal("innerWidth", 1600);
  fireEvent(window, new Event("resize"));
  expect(reopened.result.current.drawerWidth).toBe(940);
});

it("ignores resize settings and limits for a nested drawer", async () => {
  setDrawerWidthPx(options.drawerId, 900);
  const afterOpenChange = vi.fn();
  render(
    <InfoDrawer
      drawerId={options.drawerId}
      open
      nested
      resizable
      width={760}
      maxWidth={600}
      onClose={vi.fn()}
      afterOpenChange={afterOpenChange}
    />
  );
  await waitFor(() => expect(afterOpenChange).toHaveBeenCalledWith(true));
  const wrapper = document.querySelector<HTMLElement>(".ant-drawer-content-wrapper");
  expect(wrapper?.style.width).toBe("760px");
  expect(document.querySelector(".ant-splitter")).toBeNull();
  expect(getDrawerWidthPx(options.drawerId)).toBe(900);
});

it("discards an interrupted drag when the drawer closes without a resize end event", () => {
  vi.stubGlobal("innerWidth", 1920);
  setDrawerWidthPx(options.drawerId, 1277);
  const { result, rerender } = renderHook(
    (open: boolean) => useDrawerResize({ ...options, placement: "right", open }),
    { initialProps: true }
  );
  act(() => result.current.splitterProps?.onResize(1070));
  expect(result.current.drawerWidth).toBe(1070);
  rerender(false);
  // The pointer can still move during the closing animation.
  act(() => result.current.splitterProps?.onResize(1015));
  rerender(true);
  expect(result.current.drawerWidth).toBe(1277);
  expect(getDrawerWidthPx(options.drawerId)).toBe(1277);
});
