import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatShortDuration, parseArcadePulsePayload } from "./pulse-utils.ts";

describe("pulse-utils", () => {
  it("formats short durations cleanly", () => {
    assert.equal(formatShortDuration(42), "42s");
    assert.equal(formatShortDuration(185), "3m");
    assert.equal(formatShortDuration(3720), "1h 2m");
  });

  it("parses all bento sections including icons, covers, medals and plays", () => {
    const parsed = parseArcadePulsePayload(
      {
        recent_1cc: [{ id: "1", title: "Metal Slug", slug: "mslug", username: "neo", clan_tag: "bd", score: 1000, url_icon: "/i.png" }],
        recent_medals: [{ id: "m1", label: "GOTW Oro", username: "neo" }],
        recent_plays: [{ id: "p1", title: "KOF 98", slug: "kof98", username: "trinity", duration_seconds: 240, cover_url: "/c.webp" }],
        recent_downloads: [{ slug: "mslug", title: "Metal Slug", system: "NEOGEO", download_count: 50 }],
        new_games: [{ slug: "sf2", title: "SF2", system: "CPS1" }],
        new_players: [{ username: "neo", tag: "bd", avatar_seed: "seed1" }],
      },
      "en",
      (s) => `/en/games/${s}/`,
      "/en/bounties/",
      "/en/rankings/"
    );

    assert.equal(parsed.recent1cc[0]?.clanTag, "BD");
    assert.equal(parsed.recent1cc[0]?.urlIcon, "/i.png");
    assert.equal(parsed.recentMedals[0]?.label, "GOTW Oro");
    assert.equal(parsed.recentPlays[0]?.durationLabel, "4m");
    assert.equal(parsed.recentDownloads[0]?.downloadCount, 50);
    assert.equal(parsed.newPlayers[0]?.tag, "BD");
  });
});
