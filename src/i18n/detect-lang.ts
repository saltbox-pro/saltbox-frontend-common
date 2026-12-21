import { AppLanguage } from "../interfaces/locales";
import { UiEvent } from "../interfaces/ui-events";

export const APP_LANG_STORAGE_KEY = "currentLocale";
export const LOCALE_CHANGE_EVENT = UiEvent.LocaleChange;

export const normalizeLang = (value: string | null | undefined): AppLanguage | undefined => {
  if (!value) {
    return undefined;
  }

  const normalized = value.toLowerCase().trim();
  if (normalized === AppLanguage.RU || normalized.startsWith(`${AppLanguage.RU}-`)) {
    return AppLanguage.RU;
  }

  if (normalized === AppLanguage.EN || normalized.startsWith(`${AppLanguage.EN}-`)) {
    return AppLanguage.EN;
  }

  return undefined;
};

export const isLocaleStorageKey = (key: string | null): boolean => key === APP_LANG_STORAGE_KEY;

const readStoredLang = (): AppLanguage | undefined =>
  typeof localStorage === "undefined"
    ? undefined
    : normalizeLang(localStorage.getItem(APP_LANG_STORAGE_KEY));

const readDocumentLang = (): AppLanguage | undefined =>
  typeof document === "undefined" ? undefined : normalizeLang(document.documentElement.lang);

const readNavigatorLang = (): AppLanguage | undefined =>
  typeof navigator === "undefined" ? undefined : normalizeLang(navigator.language);

/**
 * Язык для хоста при старте. `document.lang` не учитывается: в шаблоне хоста он задан статически,
 * а после старта хост сам выставляет его из выбранного языка.
 */
export const detectInitialLang = (): AppLanguage =>
  readStoredLang() ?? readNavigatorLang() ?? AppLanguage.EN;

/** Язык, выбранный хостом: сохранённый выбор или `document.lang`, который выставляет хост. */
export const detectLang = (): AppLanguage =>
  readStoredLang() ?? readDocumentLang() ?? readNavigatorLang() ?? AppLanguage.EN;
