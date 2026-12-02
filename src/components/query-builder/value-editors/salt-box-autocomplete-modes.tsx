import { AutoComplete, Input } from "antd";
import { ComponentProps } from "react";
import { ValueEditorProps } from "react-querybuilder";

import type { GetOptionsCallback } from "./salt-box-options-value-editor";
import { useInNotInPasteHandler } from "./utils/use-in-not-in-paste-handler";
import { useLocalOptions } from "./utils/use-local-options";
import { usePaginatedOptions } from "./utils/use-paginated-options";

type AutoCompleteProps = ComponentProps<typeof AutoComplete>;

export type SaltBoxAutocompleteValueEditorProps = ValueEditorProps & {
  extraProps?: AutoCompleteProps;
  getOptions: GetOptionsCallback;
  remoteOptions?: boolean;
};

export const LocalAutocompleteValueEditor = ({
  getOptions,
  field,
  fieldData,
  value,
  title,
  className,
  disabled,
  handleOnChange,
  operator,
  extraProps,
}: SaltBoxAutocompleteValueEditorProps) => {
  const { options } = useLocalOptions(getOptions, field, value, fieldData);
  const inNotInOnPaste = useInNotInPasteHandler(operator, handleOnChange);

  return (
    <AutoComplete
      options={options}
      value={value}
      title={title}
      className={className}
      disabled={disabled}
      onChange={handleOnChange}
      {...extraProps}
    >
      <Input onPaste={inNotInOnPaste} />
    </AutoComplete>
  );
};

export const RemoteAutocompleteValueEditor = ({
  getOptions,
  field,
  fieldData,
  value,
  title,
  className,
  disabled,
  handleOnChange,
  operator,
  extraProps,
}: SaltBoxAutocompleteValueEditorProps) => {
  const { options, handlePopupScroll, handleOpenChange } = usePaginatedOptions(
    getOptions,
    field,
    value,
    fieldData
  );
  const inNotInOnPaste = useInNotInPasteHandler(operator, handleOnChange);

  return (
    <AutoComplete
      options={options}
      value={value}
      title={title}
      className={className}
      disabled={disabled}
      filterOption={false}
      onChange={handleOnChange}
      onPopupScroll={handlePopupScroll}
      onOpenChange={handleOpenChange}
      {...extraProps}
    >
      <Input onPaste={inNotInOnPaste} />
    </AutoComplete>
  );
};
