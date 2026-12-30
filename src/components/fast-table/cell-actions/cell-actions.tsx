import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";

import { ActionLinkButton } from "../../buttons/action-link-button";
import { BaseActionButton } from "../../buttons/base-action-button";
import { CopyToClipboardButton } from "../../buttons/copy-to-clipboard-button";
import type { CellAction, CellActionLinkComponent } from "../types";

import styles from "./cell-actions.module.css";

export type CellActionsProps<T> = {
  active: boolean;
  value: unknown;
  row: T;
  showCopy?: boolean;
  copyValue?: string;
  renderCopy?: ReactNode;
  actions?: CellAction<T>[];
  linkComponent?: CellActionLinkComponent;
};

function CellActionsInner<T>({
  active,
  value,
  row,
  showCopy,
  copyValue,
  renderCopy,
  actions = [],
  linkComponent: LinkComponent,
}: CellActionsProps<T>) {
  const visibleActions = actions.filter((action) => {
    if (!action.visible) return true;
    return action.visible(value, row);
  });

  const resolvedCopyValue = copyValue ?? String(value ?? "");
  const hasCopy = Boolean(renderCopy || (showCopy && resolvedCopyValue));

  if (!hasCopy && visibleActions.length === 0) {
    return null;
  }

  const copyButton = active ? (
    <CopyToClipboardButton text={resolvedCopyValue} />
  ) : (
    <span className={styles.placeholder} />
  );

  return (
    <span className={`${styles.actions} cell-actions`}>
      {hasCopy && (renderCopy ?? copyButton)}
      {visibleActions.map((action, index) => (
        <CellActionButton
          key={index}
          active={active}
          action={action}
          value={value}
          row={row}
          linkComponent={LinkComponent}
        />
      ))}
    </span>
  );
}

export const CellActions = observer(CellActionsInner) as typeof CellActionsInner;

const CellActionButton = observer(function CellActionButton<T>({
  active,
  action,
  value,
  row,
  linkComponent: LinkComponent,
}: {
  active: boolean;
  action: CellAction<T>;
  value: unknown;
  row: T;
  linkComponent?: CellActionLinkComponent;
}) {
  const presentation = action.getPresentation?.(value, row);
  const buttonProps = presentation?.buttonProps ?? action.buttonProps;
  // Custom button props can change the size, so keep the actual button for layout.
  if (!active && !buttonProps) return <span className={styles.placeholder} />;

  const isDisabled = action.disabled?.(value, row) ?? false;
  const href = action.getHref?.(value, row);
  const title = presentation?.title ?? action.title;
  const icon = presentation?.icon ?? action.icon;

  if (href) {
    return (
      <ActionLinkButton
        href={href}
        icon={icon}
        title={title}
        {...buttonProps}
        target={action.target ?? "_self"}
        disabled={isDisabled}
        onClick={(event) => {
          event.stopPropagation();
        }}
        linkComponent={LinkComponent}
      />
    );
  }

  return (
    <BaseActionButton
      icon={icon}
      title={title}
      {...buttonProps}
      disabled={isDisabled}
      onClick={(event) => {
        event?.stopPropagation?.();
        if (!isDisabled && action.onClick && event) {
          action.onClick(value, row, event);
        }
      }}
    />
  );
});
