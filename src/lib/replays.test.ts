import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildLeaderboardReplayItem, type LeaderboardReplayRow } from "./replay-utils.ts";
import type { PublicGame } from "@/types/game";

const baseGame: PublicGame = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "mslug",
  title: "Metal Slug",
  system: "NEOGEO",
  cover_url: null,
  max_players: 2,
  is_coop: true,
  download_count: 10,
  total_play_seconds: 100,
  rom_filename: "mslug.zip",
  ipfs_cid: "QmTestCid",
  sha256: "abc123",
  crc32: "deadbeef",
  size_bytes: 123456,
  max_valid_score: null,
  score_config: { lboard: "score" },
  game_name: null,
  adb_title: null,
  short_title: null,
  manufacturer: null,
  year: null,
  genre: null,
  serie: null,
  players: null,
  nplayers: null,
  emulator_name: null,
  input_controls: null,
  input_buttons: null,
  buttons_colors: null,
  history: null,
  history_copyright_long: null,
  youtube_video_id: null,
  url_image_ingame: null,
  url_image_title: null,
  url_image_marquee: null,
  url_image_cabinet: null,
  url_image_flyer: null,
  url_icon: null,
};

const baseRow: LeaderboardReplayRow = {
  user_id: "user-1",
  username: "cjbaezilla",
  avatar_seed: "seed-1",
  country_code: "CL",
  score: 450000,
  verification_status: "verified",
  is_supporter: true,
  global_points: 1200,
  replay_path: "mslug/user-1-123.bsv.zst",
  replay_size_bytes: 24500,
  achieved_at: "2026-12-02T10:00:00Z",
};

describe("buildLeaderboardReplayItem", () => {
  it("returns null when replay_path is missing or empty", () => {
    assert.equal(
      buildLeaderboardReplayItem(
        { ...baseRow, replay_path: null },
        baseGame,
        "https://example.supabase.co"
      ),
      null
    );
    assert.equal(
      buildLeaderboardReplayItem(
        { ...baseRow, replay_path: "   " },
        baseGame,
        "https://example.supabase.co"
      ),
      null
    );
  });

  it("returns null when game or ROM metadata is missing", () => {
    assert.equal(
      buildLeaderboardReplayItem(baseRow, undefined, "https://example.supabase.co"),
      null
    );
    assert.equal(
      buildLeaderboardReplayItem(
        baseRow,
        { ...baseGame, ipfs_cid: null },
        "https://example.supabase.co"
      ),
      null
    );
    assert.equal(
      buildLeaderboardReplayItem(
        baseRow,
        { ...baseGame, rom_filename: null },
        "https://example.supabase.co"
      ),
      null
    );
  });

  it("builds a valid LatestReplayItem with normalized replay_url and composite id", () => {
    const item = buildLeaderboardReplayItem(
      { ...baseRow, replay_path: "/mslug/user-1-123.bsv.zst" },
      baseGame,
      "https://example.supabase.co/"
    );

    assert.ok(item);
    assert.equal(item.id, "cjbaezilla-11111111-1111-4111-8111-111111111111");
    assert.equal(
      item.replay_url,
      "https://example.supabase.co/storage/v1/object/public/replays/mslug/user-1-123.bsv.zst"
    );
    assert.equal(item.replay_path, "mslug/user-1-123.bsv.zst");
    assert.equal(item.game_slug, "mslug");
    assert.equal(item.rom_filename, "mslug.zip");
    assert.equal(item.score, 450000);
    assert.equal(item.is_supporter, true);
    assert.equal(item.global_points, 1200);
  });
});
