import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getArcadeRank,
  getArcadeRankProgress,
  getArcadePrestigeLevel,
  computeArcadeBadges,
  sanitizeSocialLinks,
  toReplayModalItem,
  type PublicWebProfile,
} from "./arcade-profile.ts";

describe("getArcadeRank", () => {
  it("returns correct rank thresholds including extended tiers beyond LEYENDA", () => {
    assert.equal(getArcadeRank(0).title, "NOVATO");
    assert.equal(getArcadeRank(0).emoji, "🍼");
    assert.equal(getArcadeRank(0).iconName, "joystick");
    assert.equal(getArcadeRank(149).title, "NOVATO");
    assert.equal(getArcadeRank(150).title, "RETADOR");
    assert.equal(getArcadeRank(150).emoji, "🏹");
    assert.equal(getArcadeRank(150).iconName, "bow-arrow");
    assert.equal(getArcadeRank(450).title, "LUCHADOR");
    assert.equal(getArcadeRank(450).emoji, "✊");
    assert.equal(getArcadeRank(450).iconName, "fist");
    assert.equal(getArcadeRank(900).title, "MAESTRO");
    assert.equal(getArcadeRank(900).emoji, "🥋");
    assert.equal(getArcadeRank(900).iconName, "black-belt");
    assert.equal(getArcadeRank(1500).title, "GRAN MAESTRO");
    assert.equal(getArcadeRank(1500).emoji, "🧙‍♂️");
    assert.equal(getArcadeRank(1500).iconName, "wizard-staff");
    assert.equal(getArcadeRank(2000).title, "LEYENDA");
    assert.equal(getArcadeRank(2000).emoji, "🎸");
    assert.equal(getArcadeRank(2000).iconName, "guitar");
    assert.equal(getArcadeRank(3500).title, "TITÁN");
    assert.equal(getArcadeRank(3500).emoji, "⚡");
    assert.equal(getArcadeRank(5500).title, "SEÑOR DEL ARCADE");
    assert.equal(getArcadeRank(8500).title, "INMORTAL");
    assert.equal(getArcadeRank(13000).title, "MITO VIVIENTE");
    assert.equal(getArcadeRank(19000).title, "DEIDAD 1CC");
    assert.equal(getArcadeRank(25000).title, "PERRO CALVO SUPREMO");
    assert.equal(getArcadeRank(40000).title, "PERRO CALVO SUPREMO");
  });

  it("computes infinite prestige levels above 25,000 points", () => {
    assert.equal(getArcadePrestigeLevel(25000), 0);
    assert.equal(getArcadePrestigeLevel(29999), 0);
    assert.equal(getArcadePrestigeLevel(30000), 1);
    assert.equal(getArcadePrestigeLevel(35000), 2);
    assert.equal(getArcadePrestigeLevel(50000), 5);
  });
});

describe("getArcadeRankProgress", () => {
  it("computes remaining points and percentage across thresholds", () => {
    const start = getArcadeRankProgress(0);
    assert.equal(start.current.title, "NOVATO");
    assert.equal(start.next?.title, "RETADOR");
    assert.equal(start.pointsRemaining, 150);
    assert.equal(start.progressPct, 0);
    assert.equal(start.isMaxRank, false);

    const beforeRetador = getArcadeRankProgress(149);
    assert.equal(beforeRetador.current.title, "NOVATO");
    assert.equal(beforeRetador.pointsRemaining, 1);

    const midLuchador = getArcadeRankProgress(720);
    assert.equal(midLuchador.current.title, "LUCHADOR");
    assert.equal(midLuchador.next?.title, "MAESTRO");
    assert.equal(midLuchador.pointsRemaining, 180);
    assert.equal(midLuchador.progressPct, 60);

    const legend = getArcadeRankProgress(2000);
    assert.equal(legend.current.title, "LEYENDA");
    assert.equal(legend.next?.title, "TITÁN");
    assert.equal(legend.pointsRemaining, 1500);
    assert.equal(legend.isMaxRank, false);

    const supreme = getArcadeRankProgress(25000);
    assert.equal(supreme.current.title, "PERRO CALVO SUPREMO");
    assert.equal(supreme.next, null);
    assert.equal(supreme.pointsRemaining, 0);
    assert.equal(supreme.progressPct, 100);
    assert.equal(supreme.isMaxRank, true);
  });
});

describe("computeArcadeBadges", () => {
  it("computes expected badges for a veteran 1CC champion", () => {
    const profile: PublicWebProfile = {
      username: "cjbaezilla",
      avatar_seed: "seed",
      bio: null,
      country_code: "CL",
      is_private: false,
      social_links: {},
      total_plays: 100,
      total_play_seconds: 250 * 3600,
      global_points: 2000,
      global_rank: 1,
      first_places: 2,
      podiums: 5,
      total_1cc: 10,
      verified_replays: 3,
      netplay_matches: 100,
      followers_count: 10,
      following_count: 5,
      high_scores: [],
      recent_matches: [],
    };

    const badges = computeArcadeBadges(profile);
    const ids = badges.map((b) => b.id);
    assert.ok(ids.includes("king"));
    assert.ok(ids.includes("podium"));
    assert.ok(ids.includes("1cc_master"));
    assert.ok(ids.includes("verified_replay"));
  });
});

describe("sanitizeSocialLinks", () => {
  it("trims values, omits blanks, and drops unsafe schemes", () => {
    const result = sanitizeSocialLinks({
      x: "  @balddog  ",
      instagram: "   ",
      youtube: "https://youtube.com/@balddog",
      twitch: "balddog_live",
      discord: "balddog#0001",
      github: "cjbaezilla",
      website: "javascript:alert(1)",
    });
    assert.deepEqual(result, {
      x: "@balddog",
      youtube: "https://youtube.com/@balddog",
      twitch: "balddog_live",
      discord: "balddog#0001",
      github: "cjbaezilla",
    });
    assert.deepEqual(sanitizeSocialLinks(null), {});
  });
});

describe("toReplayModalItem", () => {
  it("propagates global_points from the public profile", () => {
    const profile: PublicWebProfile = {
      username: "cjbaezilla",
      avatar_seed: "seed",
      bio: null,
      country_code: "CL",
      is_private: false,
      social_links: {},
      total_plays: 10,
      total_play_seconds: 1200,
      global_points: 1500,
      global_rank: 2,
      first_places: 0,
      podiums: 1,
      total_1cc: 2,
      verified_replays: 1,
      netplay_matches: 0,
      followers_count: 1,
      following_count: 1,
      high_scores: [],
      recent_matches: [],
    };
    const item = toReplayModalItem(profile, {
      game_id: "g1",
      game_slug: "mslug",
      game_title: "Metal Slug",
      system: "NEOGEO",
      rom_filename: "mslug.zip",
      ipfs_cid: "Qm123",
      size_bytes: 1000,
      sha256: "abc",
      crc32: "def",
      bios: null,
      parent: null,
      score: 50000,
      achieved_at: "2026-01-01T00:00:00Z",
      rank: 1,
      total_players: 10,
      replay_path: "g1/u1.bsv.zst",
      replay_url: "https://example.com/u1.bsv.zst",
      replay_size_bytes: 512,
      verification_status: "verified",
    });
    assert.ok(item);
    assert.equal(item.global_points, 1500);
  });
});

describe("computeArcadeBadges extras", () => {
  it("emits streak, GOTW and bounty hunter medals when extras are provided", () => {
    const profile: PublicWebProfile = {
      username: "hunter",
      avatar_seed: "seed",
      bio: null,
      country_code: "CL",
      is_private: false,
      social_links: {},
      total_plays: 10,
      total_play_seconds: 1200,
      global_points: 100,
      global_rank: 5,
      first_places: 0,
      podiums: 0,
      total_1cc: 0,
      verified_replays: 0,
      netplay_matches: 0,
      followers_count: 0,
      following_count: 0,
      high_scores: [],
      recent_matches: [],
    };
    const badges = computeArcadeBadges(profile, {
      streakWeeks: 12,
      gotwMedals: [{ medal_id: "gotw_gold" }, { medal_id: "gotw_bronze" }],
      bountiesWon: 3,
    });
    const ids = badges.map((b) => b.id);
    assert.ok(ids.includes("streak"));
    assert.ok(ids.includes("gotw_gold"));
    assert.ok(ids.includes("gotw_bronze"));
    assert.ok(ids.includes("bounty_hunter"));
  });
});
