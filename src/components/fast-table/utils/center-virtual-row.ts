import type { Virtualizer } from "@tanstack/react-virtual";

type RowVirtualizer = Pick<
  Virtualizer<HTMLElement, Element>,
  "scrollElement" | "getOffsetForIndex" | "scrollToOffset"
>;

const MAX_MEASUREMENT_FRAMES = 10;

export function centerVirtualRow(virtualizer: RowVirtualizer, index: number) {
  const container = virtualizer.scrollElement;
  if (!container || container.scrollHeight <= container.clientHeight) return;

  let frame: number;
  let framesLeft = MAX_MEASUREMENT_FRAMES;
  let stableFrames = 0;
  const controller = new AbortController();
  const stop = () => {
    cancelAnimationFrame(frame);
    controller.abort();
  };
  for (const event of ["wheel", "pointerdown", "touchstart", "keydown"]) {
    container.addEventListener(event, stop, { passive: true, signal: controller.signal });
  }

  // Перенос текста меняет высоту строк в несколько проходов ResizeObserver.
  // Повторы scrollToIndex нельзя отменить при смене цели или ручной прокрутке.
  const center = () => {
    const offset = virtualizer.getOffsetForIndex(index, "center")?.[0];
    if (offset != null && Math.abs(container.scrollTop - offset) >= 1) {
      virtualizer.scrollToOffset(offset);
      stableFrames = 0;
    } else if (container.querySelector(`tr[data-index="${index}"]`)) {
      stableFrames++;
    }
    if (stableFrames >= 2 || framesLeft-- <= 0) {
      stop();
      return;
    }
    frame = requestAnimationFrame(center);
  };

  center();
  return stop;
}
