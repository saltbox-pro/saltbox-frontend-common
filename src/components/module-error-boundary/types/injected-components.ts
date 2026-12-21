import type { Component, ComponentType, FunctionComponent, ReactElement, ReactNode } from "react";

export type InjectedRouteErrorBoundaryProps = {
  children?: ReactNode;
  resetKeys?: unknown[];
  fallbackRender: (props: { error: unknown; resetErrorBoundary: () => void }) => ReactNode;
  onError?: (error: unknown, info: { componentStack?: string | null }) => void;
};

/**
 * Конструктор принимает InjectedRouteErrorBoundaryProps контравариантно,
 * поэтому классовые ErrorBoundary с union-пропсами (например, из react-error-boundary)
 * присваиваются без зависимости common от конкретной библиотеки.
 */
export type InjectedRouteErrorBoundary =
  | FunctionComponent<InjectedRouteErrorBoundaryProps>
  | (new (props: InjectedRouteErrorBoundaryProps) => Component<unknown, unknown>);

export type InjectedRouteProps = {
  key?: string | number;
  path?: string;
  element?: ReactElement;
};

export type InjectedRouteComponent = ComponentType<InjectedRouteProps>;

export type InjectedNavigate = (path: string) => void;

export type InjectedUseNavigate = () => InjectedNavigate;

export type InjectedLocation = {
  pathname: string;
};

export type InjectedUseLocation = () => InjectedLocation;

export type ModuleErrorBoundaryRouting = {
  useNavigate: InjectedUseNavigate;
  useLocation: InjectedUseLocation;
};
