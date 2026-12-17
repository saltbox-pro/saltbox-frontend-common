import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function notifyResize() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("resize", notifyResize);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener("resize", notifyResize);
  };
}

const subscribeDisabled = () => () => {};
const getWidth = () => window.innerWidth;
const getServerWidth = () => Infinity;

export function useViewportWidth(enabled = true): number {
  return useSyncExternalStore(enabled ? subscribe : subscribeDisabled, getWidth, getServerWidth);
}
