import type { PluginsStoreApi } from "../plugins";
import type { SidebarLayout } from "../store/sidebar-settings";
import type { LocalizedTextMap } from "../utils/localized-text";

import type { AppLanguage } from "./locales";

/**
 * Контракт между хостом (saltbox-frontend-root-config) и микрофронтендами.
 *
 * Описывает только минимальные поля, которые модули реально читают из сторов хоста,
 * чтобы МФ не зависели от внутренней реализации классов хоста.
 */

export interface HostServiceEnv {
  api_base_path: string;
  /** Хост отдаёт `null`, если у сервиса нет WebSocket-эндпоинта. */
  ws_server_url?: string | null;
}

export interface HostAuthUser {
  access_token?: string;
  profile?: { sub?: string };
}

export interface HostAuthStore {
  user?: HostAuthUser | null;
}

export interface HostLocaleStore {
  currentLocale: AppLanguage;
}

export type LocalePersister = (locale: AppLanguage) => Promise<void>;

/** Сохранение выбранного языка, которое хост делегирует модулю с пользовательскими настройками. */
export interface LocalePersistencePort {
  setPersister: (persist: LocalePersister | null) => void;
  applyLocale: (locale: AppLanguage) => void;
}

export interface BaseUserProfile {
  sub?: string;
  preferred_username?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
  email_verified?: boolean;
}

/** Расширенный контракт AuthStore, который хост передаёт в saltbox-frontend-base. */
export interface BaseAuthStore extends HostAuthStore {
  user?: (HostAuthUser & { profile: BaseUserProfile }) | null;
  userConfig?: unknown;
  userManager?: unknown;
  isLoading: boolean;
  isSignOut: boolean;
  error?: Error;
  signIn: (redirectURI?: string) => Promise<void>;
  signOut: (redirectURI?: string) => Promise<void>;
  handleSigninRedirectCallback: () => Promise<unknown> | undefined;
}

/** Расширенный контракт LocaleStore, который хост передаёт в saltbox-frontend-base. */
export interface BaseLocaleStore extends HostLocaleStore {
  supportedLocales: AppLanguage[];
  setLocale: (locale: AppLanguage) => Promise<void>;
}

export type MenuLayoutStatus = "pending" | "retrying" | "loaded" | "failed" | "unavailable";

export interface BaseMenuStore<TMenuItem = HostMenuItem> {
  sortedMenu: TMenuItem[];
  sortedSettingsMenu: TMenuItem[];
  isModulesLoading?: boolean;
  isAvailableModulePath?: (pathname: string) => boolean;
  isFullBleedModulePath?: (pathname: string) => boolean;
}

export interface BaseMenuLayoutStore<TMenuItem = HostMenuItem> extends BaseMenuStore<TMenuItem> {
  menuCatalog: TMenuItem[];
  orderedMenuCatalog: TMenuItem[];
  visibleMenu: TMenuItem[];
  hiddenMenu: TMenuItem[];
  defaultHiddenItems: string[];
  hiddenItems: string[];
  layout: SidebarLayout | null;
  layoutStatus: MenuLayoutStatus;
  retryLayoutLoad: () => void;
  setLayout: (layout: SidebarLayout) => Promise<void>;
  resetLayout: () => Promise<void>;
}

export interface BaseCustomProps<TMenuItem = HostMenuItem> {
  authStore: BaseAuthStore;
  localeStore: BaseLocaleStore;
  menuStore: BaseMenuStore<TMenuItem>;
}

export interface DiscoveryService<TEnv = HostServiceEnv> {
  service_name: string;
  env: TEnv;
}

export type HostMenuLabel = string | LocalizedTextMap;

export interface HostMenuItem<TIcon = string> {
  key: string;
  label: HostMenuLabel;
  priority?: number;
  icon?: TIcon;
  path?: string;
  href?: string;
  additionalActivePaths?: string[];
  drawer?: unknown;
  submenu?: HostMenuItem<TIcon>[];
  children?: HostMenuItem<TIcon>[];
}

/** Управление меню, которое хост передаёт модулям вторым необязательным аргументом. */
export interface MenuLayoutPort {
  setLayoutPersister: (
    persist: ((layout: SidebarLayout | undefined) => Promise<void>) | null
  ) => void;
  setLayoutLoader?: (load: (() => void) | null) => void;
  applyStoredLayout: (layout: SidebarLayout | undefined) => void;
  failLayoutLoad?: () => void;
}

export type HostModuleInit<TEnv = HostServiceEnv> = (
  authStore: HostAuthStore,
  services: DiscoveryService<TEnv>[],
  localeStore: HostLocaleStore & LocalePersistencePort,
  pluginsStore: PluginsStoreApi,
  menuLayoutPort?: MenuLayoutPort
) => Promise<void> | void;

export interface SaltboxModule<TLifecycle = unknown, TMenuItem = HostMenuItem> {
  name: string;
  path: string;
  singleSpaLifecycle: TLifecycle;
  fullBleed?: boolean;
  menuConfig?: TMenuItem;
  settingsConfig?: TMenuItem | TMenuItem[];
  plugins?: PluginsStoreApi["plugins"];
  init?: HostModuleInit;
}

export interface SaltboxModuleExports<TLifecycle = unknown, TMenuItem = HostMenuItem> {
  saltboxModule: SaltboxModule<TLifecycle, TMenuItem>;
}
