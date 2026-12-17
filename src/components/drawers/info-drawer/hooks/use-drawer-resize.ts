import { useEffect, useState, useSyncExternalStore } from "react";

import { useViewportWidth } from "saltbox-common/hooks/useViewportWidth";
import { subscribeUserSettings } from "saltbox-common/store/user-settings-store";

import { getDrawerWidthPx, setDrawerWidthPx } from "../settings/drawer-width-settings";
import type { DrawerPlacement } from "../types";

interface UseDrawerResizeOptions {
  drawerId: string;
  width: number | string;
  placement: DrawerPlacement;
  enabled: boolean;
  open: boolean;
  minWidth: number;
  maxWidth?: number;
}

const subscribeDisabled = () => () => {};

export function useDrawerResize({
  drawerId,
  width,
  placement,
  enabled,
  open,
  minWidth,
  maxWidth = Infinity,
}: UseDrawerResizeOptions) {
  const resizable =
    enabled && typeof width === "number" && (placement === "left" || placement === "right");
  const [draggedWidth, setDraggedWidth] = useState<number | null>(null);
  const viewportWidth = useViewportWidth(resizable && open);
  const storedWidth = useSyncExternalStore(
    resizable ? subscribeUserSettings : subscribeDisabled,
    () => (resizable ? getDrawerWidthPx(drawerId) : undefined),
    () => undefined
  );

  // Closing mid-drag can unmount Splitter before it emits onResizeEnd.
  useEffect(() => {
    if (!open) setDraggedWidth(null);
  }, [open]);

  if (!resizable) {
    return { drawerWidth: width, splitterProps: null };
  }

  const min = Math.min(minWidth, viewportWidth);
  const max = Math.min(viewportWidth, Math.max(min, maxWidth));
  const clamp = (value: number) => Math.min(max, Math.max(min, value));
  const savedWidth = clamp(storedWidth ?? width);
  const drawerWidth = draggedWidth === null ? savedWidth : clamp(draggedWidth);

  function handleResizeEnd(nextWidth: number | null) {
    setDraggedWidth(null);
    if (!open || nextWidth === null) return;
    const finalWidth = clamp(nextWidth);
    // A viewport limit alone must not replace the user's preferred width.
    if (Math.abs(finalWidth - savedWidth) >= 1) setDrawerWidthPx(drawerId, finalWidth);
  }

  return {
    drawerWidth,
    splitterProps: {
      placement,
      viewportWidth,
      width: drawerWidth,
      minWidth: min,
      maxWidth: max,
      onResize: (nextWidth: number) => {
        if (open) setDraggedWidth(nextWidth);
      },
      onResizeEnd: handleResizeEnd,
    },
  };
}
