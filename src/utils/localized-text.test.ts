import { describe, expect, it } from "vitest";

import { getLocalizedText } from "./localized-text";

describe("getLocalizedText", () => {
  it("trims plain string values", () => {
    expect(getLocalizedText("  Minions  ", "en")).toBe("Minions");
  });

  it("returns empty string for null and undefined", () => {
    expect(getLocalizedText(null, "en")).toBe("");
    expect(getLocalizedText(undefined, "ru")).toBe("");
  });

  it("resolves regional locale codes like ru-RU to ru", () => {
    expect(getLocalizedText({ en: "Jobs", ru: "  Задачи  " }, "ru-RU")).toBe("Задачи");
  });

  it("falls back to en before taking the first available value", () => {
    expect(getLocalizedText({ de: "Aufgaben", en: "Jobs" }, "fr")).toBe("Jobs");
    expect(getLocalizedText({ de: "Aufgaben" }, "fr")).toBe("Aufgaben");
  });
});
