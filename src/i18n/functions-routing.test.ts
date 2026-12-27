import assert from "node:assert/strict";
import test from "node:test";
import {
  buildLocalizedShellPath,
  extractDynamicSegment,
  isEnglishPathname,
  resolveAcceptLanguageLocale,
  resolveLegacyRedirectPath,
  resolveSupportedLocale,
} from "../../functions/_lib/locale.ts";

test("resolveSupportedLocale accepts es/en and rejects unsupported values", () => {
  assert.equal(resolveSupportedLocale("es"), "es");
  assert.equal(resolveSupportedLocale("EN"), "en");
  assert.equal(resolveSupportedLocale(" en "), "en");
  assert.equal(resolveSupportedLocale("fr"), null);
  assert.equal(resolveSupportedLocale(undefined), null);
  assert.equal(resolveSupportedLocale(["es"]), null);
});

test("buildLocalizedShellPath generates localized and legacy fallback shells", () => {
  assert.equal(buildLocalizedShellPath("replays", "es"), "/es/replays/_/");
  assert.equal(buildLocalizedShellPath("replays", "en"), "/en/replays/_/");
  assert.equal(buildLocalizedShellPath("room", "en"), "/en/room/_/");
  assert.equal(buildLocalizedShellPath("u", "es"), "/es/u/_/");
  assert.equal(buildLocalizedShellPath("games", "en"), "/en/games/_/");
  assert.equal(buildLocalizedShellPath("replays", null), "/es/replays/_/");
});

test("extractDynamicSegment resolves replay and profile IDs with or without locale prefix", () => {
  assert.equal(
    extractDynamicSegment(
      "/en/replays/ff311dcd-abb2-498e-ab09-d0a3038b6020/",
      true
    ),
    "ff311dcd-abb2-498e-ab09-d0a3038b6020"
  );
  assert.equal(
    extractDynamicSegment("/es/replays/carlos-1234/", true),
    "carlos-1234"
  );
  assert.equal(
    extractDynamicSegment("/replays/carlos-1234/", false),
    "carlos-1234"
  );
  assert.equal(extractDynamicSegment("/es/u/juan%20perez/", true), "juan perez");
  assert.equal(extractDynamicSegment("/u/juan%20perez/", false), "juan perez");
  assert.equal(extractDynamicSegment("/es/replays/", true), "");
});

test("isEnglishPathname detects /en and /en/* without false positives", () => {
  assert.equal(isEnglishPathname("/en"), true);
  assert.equal(isEnglishPathname("/en/"), true);
  assert.equal(isEnglishPathname("/en/games/"), true);
  assert.equal(isEnglishPathname("/es/games/"), false);
  assert.equal(isEnglishPathname("/english/"), false);
});

test("resolveAcceptLanguageLocale and resolveLegacyRedirectPath handle legacy routes", () => {
  assert.equal(resolveAcceptLanguageLocale("en-US,en;q=0.9"), "en");
  assert.equal(resolveAcceptLanguageLocale("es-CL,es;q=0.9,en;q=0.8"), "es");
  assert.equal(resolveAcceptLanguageLocale(null), "es");

  assert.equal(resolveLegacyRedirectPath("/games", "en-US"), "/en/games/");
  assert.equal(resolveLegacyRedirectPath("/games/", "es-ES"), "/es/games/");
  assert.equal(
    resolveLegacyRedirectPath("/wiki/primeros-pasos/", "en"),
    "/en/wiki/primeros-pasos/"
  );
  assert.equal(
    resolveLegacyRedirectPath(
      "/replays/cjbaezilla-757a168e-fd9a-408c-9711-844f81865365",
      "en-US"
    ),
    "/en/replays/cjbaezilla-757a168e-fd9a-408c-9711-844f81865365/"
  );
  assert.equal(
    resolveLegacyRedirectPath(
      "/replays/cjbaezilla-757a168e-fd9a-408c-9711-844f81865365",
      "es-CL"
    ),
    "/es/replays/cjbaezilla-757a168e-fd9a-408c-9711-844f81865365/"
  );
  assert.equal(resolveLegacyRedirectPath("/u/cjbaezilla/", "en-US"), "/en/u/cjbaezilla/");
  assert.equal(resolveLegacyRedirectPath("/room/ABC123", "es-ES"), "/es/room/ABC123/");
  assert.equal(resolveLegacyRedirectPath("/clan/mecha-dogs", "en-US"), "/en/clan/mecha-dogs/");
  assert.equal(resolveLegacyRedirectPath("/profile", "es-CL"), "/es/profile/");
  assert.equal(resolveLegacyRedirectPath("/en/replays/cjbaezilla-757a168e-fd9a-408c-9711-844f81865365/", "en"), null);
  assert.equal(resolveLegacyRedirectPath("/es/u/cjbaezilla/", "en"), null);
  assert.equal(resolveLegacyRedirectPath("/es/games/", "en"), null);
  assert.equal(resolveLegacyRedirectPath("/api/wallets/link", "en"), null);
  assert.equal(resolveLegacyRedirectPath("/", "en"), null);

  assert.equal(
    resolveLegacyRedirectPath("/privacy/", "es-CL"),
    "/es/wiki/politica-de-privacidad/"
  );
  assert.equal(
    resolveLegacyRedirectPath("/privacy", "en-US"),
    "/en/wiki/politica-de-privacidad/"
  );
  assert.equal(
    resolveLegacyRedirectPath("/en/privacy/", "es-ES"),
    "/en/wiki/politica-de-privacidad/"
  );
  assert.equal(
    resolveLegacyRedirectPath("/es/terms/", "en-US"),
    "/es/wiki/terminos-de-servicio/"
  );
  assert.equal(
    resolveLegacyRedirectPath("/terms/", "en-US"),
    "/en/wiki/terminos-de-servicio/"
  );
});
