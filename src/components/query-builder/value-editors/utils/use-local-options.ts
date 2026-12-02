import { useEffect, useRef, useState } from "react";
import { ValueEditorProps } from "react-querybuilder";

import type { GetOptionsCallback, OptionItem } from "../salt-box-options-value-editor";

export const useLocalOptions = (
  getOptions: GetOptionsCallback,
  field: string,
  value: unknown,
  fieldData: ValueEditorProps["fieldData"]
) => {
  const [options, setOptions] = useState<OptionItem[]>([]);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    const requestSeq = ++requestSeqRef.current;

    getOptions({ field, value, fieldData }, (nextOptions) => {
      if (requestSeq !== requestSeqRef.current) {
        return;
      }

      setOptions(nextOptions);
    });
  }, [field, fieldData, getOptions, value]);

  return { options };
};
