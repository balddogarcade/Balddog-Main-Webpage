import assert from "node:assert/strict";
import test from "node:test";
import {
  buildLocalizedShellPath,
  extractDynamicSegment,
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
  assert.equal(buildLocalizedShellPath("replays", null), "/replays/_/");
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
