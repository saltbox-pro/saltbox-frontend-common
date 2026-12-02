import { useEffect, useState } from "react";

const DEFAULT_DELAY_MS = 300;

export const useDebouncedValue = <T>(value: T, delayMs: number = DEFAULT_DELAY_MS): T => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      clearTimeout(timerId);
    };
  }, [value, delayMs]);

  return debouncedValue;
};
