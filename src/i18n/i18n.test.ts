import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isValidLocale, normalizeLocale } from "./config.ts";
import {
  extractLocaleFromPath,
  localizePath,
  stripLocalePrefix,
  switchLocalePath,
} from "./routing.ts";
import { es } from "./es.ts";
import { en } from "./en.ts";
import { translateGenre } from "./taxonomy.ts";
import { buildLocalizedAlternates } from "./seo.ts";

function collectLeafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

function getByPath(obj: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object") {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

describe("i18n config", () => {
  it("validates supported locales", () => {
    assert.equal(isValidLocale("es"), true);
    assert.equal(isValidLocale("en"), true);
    assert.equal(isValidLocale("fr"), false);
    assert.equal(isValidLocale(null), false);
  });

  it("normalizes regional locale tags and falls back to es", () => {
    assert.equal(normalizeLocale("en-US"), "en");
    assert.equal(normalizeLocale("es_AR"), "es");
    assert.equal(normalizeLocale("pt-BR"), "es");
    assert.equal(normalizeLocale(undefined), "es");
  });
});

describe("i18n routing", () => {
  it("extracts locale from pathnames", () => {
    assert.equal(extractLocaleFromPath("/es/games/"), "es");
    assert.equal(extractLocaleFromPath("/en/replays/abc/"), "en");
    assert.equal(extractLocaleFromPath("/games/"), null);
  });

  it("strips locale prefixes cleanly", () => {
    assert.equal(stripLocalePrefix("/es/"), "/");
    assert.equal(stripLocalePrefix("/en"), "/");
    assert.equal(stripLocalePrefix("/en/games/kof98/"), "/games/kof98/");
    assert.equal(stripLocalePrefix("/wiki/netplay/"), "/wiki/netplay/");
  });

  it("localizes internal paths with trailing slash and preserves query/hash", () => {
    assert.equal(localizePath("/", "en"), "/en/");
    assert.equal(localizePath("/games", "es"), "/es/games/");
    assert.equal(localizePath("/es/games/?sort=newest#top", "en"), "/en/games/?sort=newest#top");
    assert.equal(localizePath("https://discord.gg/abc", "en"), "https://discord.gg/abc");
  });

  it("switches locale while preserving path, query, and hash", () => {
    assert.equal(
      switchLocalePath("/es/replays/123/", "en", "?t=10", "#player"),
      "/en/replays/123/?t=10#player",
    );
    assert.equal(switchLocalePath("/", "en"), "/en/");
  });
});

describe("i18n dictionaries", () => {
  it("es and en dictionaries have identical keys and non-empty strings", () => {
    const esKeys = collectLeafKeys(es as unknown as Record<string, unknown>);
    const enKeys = collectLeafKeys(en as unknown as Record<string, unknown>);
    assert.deepEqual(enKeys, esKeys);

    for (const key of esKeys) {
      const esVal = getByPath(es as unknown as Record<string, unknown>, key);
      const enVal = getByPath(en as unknown as Record<string, unknown>, key);
      assert.equal(typeof esVal, "string", `es.${key} must be a string`);
      assert.equal(typeof enVal, "string", `en.${key} must be a string`);
      assert.ok((esVal as string).trim().length > 0, `es.${key} must be non-empty`);
      assert.ok((enVal as string).trim().length > 0, `en.${key} must be non-empty`);
    }
  });
});

describe("i18n taxonomy and seo", () => {
  it("translates known genres to es and en and falls back to raw value", () => {
    assert.equal(translateGenre("Lucha", "en"), "Fighting");
    assert.equal(translateGenre("Fighting", "es"), "Lucha");
    assert.equal(translateGenre("Shooter / Flying", "es"), "Shooter / Flying");
    assert.equal(translateGenre("Shooter / Flying", "en"), "Shooter / Flying");
    assert.equal(translateGenre("Custom Genre", "en"), "Custom Genre");
  });

  it("builds hreflang alternates and canonical URL for a locale", () => {
    const alt = buildLocalizedAlternates("/games/kof98", "en");
    assert.equal(alt.canonical, "/en/games/kof98/");
    assert.deepEqual(alt.languages, {
      es: "/es/games/kof98/",
      en: "/en/games/kof98/",
      "x-default": "/es/games/kof98/",
    });
  });
});
