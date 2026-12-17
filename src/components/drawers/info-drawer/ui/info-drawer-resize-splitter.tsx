import { Splitter } from "antd";
import type { PropsWithChildren } from "react";

import type { HorizontalDrawerPlacement } from "../types";

import styles from "./info-drawer-resize-splitter.module.css";

interface InfoDrawerResizeSplitterProps extends PropsWithChildren {
  placement: HorizontalDrawerPlacement;
  width: number;
  minWidth: number;
  maxWidth: number;
  viewportWidth: number;
  onResize: (width: number) => void;
  onResizeEnd: (width: number | null) => void;
}

const readPanelWidth = (sizes: number[], contentIndex: number): number | null => {
  const nextWidth = sizes[contentIndex];
  if (typeof nextWidth !== "number" || !Number.isFinite(nextWidth)) return null;
  return nextWidth;
};

export function InfoDrawerResizeSplitter({
  placement,
  width,
  minWidth,
  maxWidth,
  viewportWidth,
  onResize,
  onResizeEnd,
  children,
}: InfoDrawerResizeSplitterProps) {
  const contentIndex = placement === "right" ? 1 : 0;
  // Control both panels so Splitter cannot reuse the spacer size from the last drag.
  const spacer = (
    <Splitter.Panel
      key="spacer"
      className={styles.spacer}
      size={viewportWidth - width}
      min={viewportWidth - maxWidth}
      max={viewportWidth - minWidth}
    />
  );
  const content = (
    <Splitter.Panel
      key="content"
      className={styles.content}
      size={width}
      min={minWidth}
      max={maxWidth}
    >
      {children}
    </Splitter.Panel>
  );

  return (
    <div className={`${styles.root} ${styles[placement]}`}>
      <Splitter
        className={styles.splitter}
        onResize={(sizes) => {
          const next = readPanelWidth(sizes, contentIndex);
          if (next !== null) onResize(next);
        }}
        onResizeEnd={(sizes) => onResizeEnd(readPanelWidth(sizes, contentIndex))}
      >
        {placement === "right" ? [spacer, content] : [content, spacer]}
      </Splitter>
    </div>
  );
}
