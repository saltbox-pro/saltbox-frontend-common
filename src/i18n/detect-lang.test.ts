import { afterEach, describe, expect, it, vi } from "vitest";

import { AppLanguage } from "../interfaces/locales";

import {
  APP_LANG_STORAGE_KEY,
  detectInitialLang,
  detectLang,
  isLocaleStorageKey,
} from "./detect-lang";

interface Environment {
  stored?: string | null;
  documentLang?: string;
  navigatorLang?: string;
}

const stubEnvironment = ({ stored = null, documentLang = "", navigatorLang = "" }: Environment) => {
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => (key === APP_LANG_STORAGE_KEY ? stored : null),
  });
  vi.stubGlobal("document", { documentElement: { lang: documentLang } });
  vi.stubGlobal("navigator", { language: navigatorLang });
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("detectInitialLang", () => {
  it("prefers the stored host choice", () => {
    stubEnvironment({ stored: "ru", documentLang: "en", navigatorLang: "en-US" });
    expect(detectInitialLang()).toBe(AppLanguage.RU);
  });

  it("ignores the static document lang and uses the browser language", () => {
    stubEnvironment({ documentLang: "en", navigatorLang: "ru-RU" });
    expect(detectInitialLang()).toBe(AppLanguage.RU);
  });

  it("falls back to en for an unsupported browser language", () => {
    stubEnvironment({ navigatorLang: "de-DE" });
    expect(detectInitialLang()).toBe(AppLanguage.EN);
  });
});

describe("detectLang", () => {
  it("uses the document lang set by the host when nothing is stored", () => {
    stubEnvironment({ documentLang: "ru", navigatorLang: "en-US" });
    expect(detectLang()).toBe(AppLanguage.RU);
  });

  it("ignores the legacy i18nextLng key", () => {
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => (key === "i18nextLng" ? "ru" : null),
    });
    vi.stubGlobal("document", { documentElement: { lang: "" } });
    vi.stubGlobal("navigator", { language: "en-US" });
    expect(detectLang()).toBe(AppLanguage.EN);
  });
});

describe("isLocaleStorageKey", () => {
  it("matches only the host locale key", () => {
    expect(isLocaleStorageKey(APP_LANG_STORAGE_KEY)).toBe(true);
    expect(isLocaleStorageKey("i18nextLng")).toBe(false);
  });
});
