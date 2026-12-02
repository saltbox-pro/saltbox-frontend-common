import {
  LocalAutocompleteValueEditor,
  RemoteAutocompleteValueEditor,
  type SaltBoxAutocompleteValueEditorProps,
} from "./salt-box-autocomplete-modes";

export const SaltBoxAutocompleteValueEditor = (props: SaltBoxAutocompleteValueEditorProps) => {
  if (props.remoteOptions) {
    return <RemoteAutocompleteValueEditor {...props} />;
  }

  return <LocalAutocompleteValueEditor {...props} />;
};
