import { AntDValueEditor } from "@react-querybuilder/antd";
import { FC, memo } from "react";
import { ValueEditorProps } from "react-querybuilder";

import { FullWidthValueEditor } from "./full-width-value-editor";
import { SaltBoxDateTimeValueEditor } from "./salt-box-datetime-value-editor";
import { SaltBoxMinionValueEditor } from "./salt-box-minion-value-editor";
import { SaltBoxMultiselectValueEditor } from "./salt-box-multiselect-value-editor";
import { useInNotInPasteHandler } from "./utils/use-in-not-in-paste-handler";

export type OptionItem = { value: string; label?: string };

export type GetOptionsPage = {
  skip: number;
  limit: number;
};

export type GetOptionsMeta = {
  total?: number;
  failed?: boolean;
};

export type GetOptionsParams = {
  field: string;
  value: unknown;
  fieldData?: ValueEditorProps["fieldData"];
  page?: GetOptionsPage;
};

export type GetOptionsCallback = (
  params: GetOptionsParams,
  setOptions: (options: OptionItem[], meta?: GetOptionsMeta) => void
) => void;

export type SaltBoxOptionsValueEditorProps = ValueEditorProps & {
  getOptions?: GetOptionsCallback;
  remoteOptions?: boolean;
};

export const SaltBoxOptionsValueEditor: FC<SaltBoxOptionsValueEditorProps> = memo(
  ({ getOptions, remoteOptions = false, ...props }) => {
    const onPaste = useInNotInPasteHandler(props.operator, props.handleOnChange);
    const antdExtraProps =
      props.operator === "in" || props.operator === "notIn" ? { onPaste } : undefined;

    const editor =
      props?.inputType === "datetime-local" ? (
        <SaltBoxDateTimeValueEditor {...props} />
      ) : props?.fieldData?.type === "multiselect" ? (
        <SaltBoxMultiselectValueEditor {...props} />
      ) : getOptions != null ? (
        <SaltBoxMinionValueEditor
          getOptions={getOptions}
          remoteOptions={remoteOptions}
          {...props}
        />
      ) : (
        <AntDValueEditor {...props} extraProps={antdExtraProps} />
      );

    return <FullWidthValueEditor>{editor}</FullWidthValueEditor>;
  }
);
