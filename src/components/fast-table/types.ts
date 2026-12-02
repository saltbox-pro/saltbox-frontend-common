import type { Row } from "@tanstack/react-table";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";

import type { ActionLinkLinkComponent } from "saltbox-common/components/buttons/action-link-button";
import type { BaseActionButtonProps } from "saltbox-common/components/buttons/base-action-button";

export type CellActionLinkComponent = ActionLinkLinkComponent;

export type CellActionButtonProps = Partial<
  Omit<BaseActionButtonProps, "icon" | "title" | "disabled" | "onClick">
>;

export type CellActionPresentation = {
  title?: string;
  icon?: ReactNode;
  buttonProps?: CellActionButtonProps;
};

export type CellAction<T = any> = {
  icon: ReactNode;
  title?: string;
  visible?: (value: any, row: T) => boolean;
  disabled?: (value: any, row: T) => boolean;
  onClick?: (value: any, row: T, event: MouseEvent) => void;
  getHref?: (value: any, row: T) => string;
  target?: "_blank" | "_self";
  buttonProps?: CellActionButtonProps;
  getPresentation?: (value: any, row: T) => CellActionPresentation | undefined;
};

export type CellMeta<T = any> = {
  columnTitle?: string;
  showCopy?: boolean;
  copyValue?: (row: T) => string;
  renderCopy?: (row: T) => ReactNode;
  getTitle?: (value: unknown, row: T) => string | undefined;
  actions?: CellAction<T>[];
  tdClassName?: string;
  width?: number | string;
  minWidth?: number;
  maxWidth?: number;
  fixedWidth?: number;
  color?: "accent";
  ellipsis?: boolean;
  emptyValue?: ReactNode;
};

declare module "@tanstack/react-table" {
  interface ColumnMeta<TData, TValue> extends CellMeta<TData> {}
}

export type FastTableRowClickHandler<DataType> = (
  item: DataType,
  event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>
) => void;

export type FastTableRowModifierClickHandler<DataType> = (
  row: Row<DataType>,
  event: MouseEvent<HTMLElement>
) => boolean;
