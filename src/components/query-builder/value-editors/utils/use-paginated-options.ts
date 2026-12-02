import { UIEvent, useCallback, useEffect, useRef, useState } from "react";
import { ValueEditorProps } from "react-querybuilder";

import { useDebouncedValue } from "saltbox-common/hooks/useDebouncedValue";

import type { GetOptionsCallback, OptionItem } from "../salt-box-options-value-editor";

const OPTIONS_PAGE_SIZE = 25;
const POPUP_SCROLL_THRESHOLD_PX = 24;

export const usePaginatedOptions = (
  getOptions: GetOptionsCallback,
  field: string,
  value: unknown,
  fieldData: ValueEditorProps["fieldData"]
) => {
  const [options, setOptions] = useState<OptionItem[]>([]);
  const isLoadingRef = useRef(false);
  const nextSkipRef = useRef(0);
  const totalRef = useRef(0);
  const requestSeqRef = useRef(0);
  const pendingAppendRef = useRef(false);
  const failedRef = useRef(false);
  const fieldDataRef = useRef(fieldData);
  const prevFieldRef = useRef(field);
  const preferLiveValueRef = useRef(false);
  const loadPageRef = useRef<(skip: number, append: boolean) => void>(() => undefined);

  const debouncedValue = useDebouncedValue(value);

  if (prevFieldRef.current !== field) {
    prevFieldRef.current = field;
    preferLiveValueRef.current = true;
  }

  if (preferLiveValueRef.current && Object.is(debouncedValue, value)) {
    preferLiveValueRef.current = false;
  }

  const valueForRequest = preferLiveValueRef.current ? value : debouncedValue;

  fieldDataRef.current = fieldData;

  const loadPage = useCallback(
    (skip: number, append: boolean) => {
      if (append) {
        if (isLoadingRef.current) {
          pendingAppendRef.current = true;
          return;
        }
      } else {
        isLoadingRef.current = false;
      }

      if (isLoadingRef.current) {
        return;
      }

      isLoadingRef.current = true;
      const requestSeq = ++requestSeqRef.current;

      getOptions(
        {
          field,
          value: valueForRequest,
          fieldData: fieldDataRef.current,
          page: { skip, limit: OPTIONS_PAGE_SIZE },
        },
        (nextOptions, meta) => {
          if (requestSeq !== requestSeqRef.current) {
            return;
          }

          isLoadingRef.current = false;

          if (meta?.failed) {
            if (!append) {
              failedRef.current = true;
            }
            pendingAppendRef.current = false;
            return;
          }

          failedRef.current = false;

          if (append && nextOptions.length === 0) {
            totalRef.current = skip;
            nextSkipRef.current = skip;
            pendingAppendRef.current = false;
            return;
          }

          if (meta?.total !== undefined) {
            totalRef.current = meta.total;
          } else if (!append) {
            totalRef.current = nextOptions.length;
          }

          const nextSkip = skip + nextOptions.length;
          nextSkipRef.current = nextSkip;

          if (!append) {
            setOptions(nextOptions);
          } else {
            setOptions((prevOptions) => {
              const seenValues = new Set(prevOptions.map((option) => option.value));
              return [
                ...prevOptions,
                ...nextOptions.filter((option) => !seenValues.has(option.value)),
              ];
            });
          }

          if (pendingAppendRef.current && nextSkip < totalRef.current) {
            pendingAppendRef.current = false;
            loadPageRef.current(nextSkip, true);
          }
        }
      );
    },
    [field, getOptions, valueForRequest]
  );

  loadPageRef.current = loadPage;

  useEffect(() => {
    pendingAppendRef.current = false;
    nextSkipRef.current = 0;
    totalRef.current = 0;
    failedRef.current = false;
    loadPage(0, false);
  }, [loadPage]);

  const handlePopupScroll = useCallback(
    (event: UIEvent<HTMLDivElement>) => {
      const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
      const distanceToBottom = scrollHeight - scrollTop - clientHeight;
      const isNearBottom = distanceToBottom <= POPUP_SCROLL_THRESHOLD_PX;

      if (!isNearBottom) {
        pendingAppendRef.current = false;
        return;
      }

      if (nextSkipRef.current >= totalRef.current) {
        return;
      }

      if (isLoadingRef.current) {
        pendingAppendRef.current = true;
        return;
      }

      loadPage(nextSkipRef.current, true);
    },
    [loadPage]
  );

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open || isLoadingRef.current) {
        return;
      }

      if (failedRef.current || options.length === 0) {
        failedRef.current = false;
        nextSkipRef.current = 0;
        totalRef.current = 0;
        loadPage(0, false);
      }
    },
    [loadPage, options.length]
  );

  return { options, handlePopupScroll, handleOpenChange };
};
