import { type ReactNode, useLayoutEffect } from "react";

import { PageSelectionSummary } from "../../selected-items-counter/ui/page-selection-summary";

import { FastTableToolbarButtons } from "./fast-table-toolbar-buttons";
import { useFastTableToolbarModel, useFastTableToolbarStore } from "./fast-table-toolbar-context";

import "./fast-table-toolbar.css";

export function FastTableToolbar({ children }: { children?: ReactNode }) {
  const store = useFastTableToolbarStore();
  const model = useFastTableToolbarModel();

  useLayoutEffect(() => {
    if (!store) {
      return;
    }
    store.claimExternalToolbar();
    return () => store.releaseExternalToolbar();
  }, [store]);

  if (!model && !children) {
    return null;
  }

  return (
    <>
      {model?.selection && <PageSelectionSummary {...model.selection} />}
      {(children || model?.refresh || model?.showColumnControls) && (
        <div className="fast-table-toolbar">
          {children}
          {model && <FastTableToolbarButtons {...model} />}
        </div>
      )}
    </>
  );
}
