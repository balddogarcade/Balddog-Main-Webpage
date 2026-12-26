import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatShortDuration, parseArcadePulsePayload } from "./pulse-utils.ts";

describe("pulse-utils", () => {
  it("formats short durations cleanly", () => {
    assert.equal(formatShortDuration(42), "42s");
    assert.equal(formatShortDuration(185), "3m");
    assert.equal(formatShortDuration(3720), "1h 2m");
  });

  it("parses all bento sections including icons, covers, medals, ranks and plays", () => {
    const parsed = parseArcadePulsePayload(
      {
        recent_1cc: [{ id: "1", title: "Metal Slug", slug: "mslug", username: "neo", clan_tag: "bd", score: 1000, url_icon: "/i.png" }],
        recent_medals: [{ id: "m1", label: "GOTW Oro", username: "neo", kind: "gotw", event_at: "2026-12-26T00:00:00Z" }],
        recent_ranks: [{ user_id: "u1", username: "neo", clan_tag: "bd", global_points: 1850, achieved_at: "2026-12-26T00:00:00Z" }],
        recent_plays: [{ id: "p1", title: "KOF 98", slug: "kof98", username: "trinity", duration_seconds: 240, cover_url: "/c.webp" }],
        recent_downloads: [{ slug: "mslug", title: "Metal Slug", system: "NEOGEO", download_count: 50, last_downloaded_at: "2026-12-26T00:00:00Z" }],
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
    assert.equal(parsed.recentMedals[0]?.kind, "gotw");
    assert.equal(parsed.recentRanks[0]?.globalPoints, 1850);
    assert.equal(parsed.recentRanks[0]?.clanTag, "BD");
    assert.equal(parsed.recentPlays[0]?.durationLabel, "4m");
    assert.equal(parsed.recentDownloads[0]?.downloadCount, 50);
    assert.equal(parsed.recentDownloads[0]?.lastDownloadedAt, "2026-12-26T00:00:00Z");
    assert.equal(parsed.newPlayers[0]?.tag, "BD");
  });
});
