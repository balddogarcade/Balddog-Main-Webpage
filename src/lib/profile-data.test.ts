import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeHistorySummary,
  computeScoresSummary,
  enrichHighScores,
  enrichMatchHistory,
  filterAndSortScores,
  filterMatches,
  formatRelativeDateEs,
  type GameMetaRow,
  type RawMyHighScoreRow,
  type RawMyMatchRow,
} from "./profile-data.ts";

const sampleGames = new Map<string, GameMetaRow>([
  [
    "g1",
    {
      id: "g1",
      slug: "metal-slug",
      title: "Metal Slug",
      system: "neogeo",
      cover_url: null,
      rom_filename: "mslug.zip",
      ipfs_cid: "cid1",
      size_bytes: 1000,
      sha256: "abc",
      crc32: "123",
    },
  ],
  [
    "g2",
    {
      id: "g2",
      slug: "sf2ce",
      title: "Street Fighter II' CE",
      system: "cps1",
      cover_url: "https://cdn.example.com/sf2ce.webp",
      rom_filename: "sf2ce.zip",
      ipfs_cid: "cid2",
      size_bytes: 2000,
      sha256: "def",
      crc32: "456",
    },
  ],
]);

describe("profile-data", () => {
  it("enrichHighScores attaches game title, slug, system and cover_url", () => {
    const raw: RawMyHighScoreRow[] = [
      {
        id: "s1",
        game_id: "g1",
        score: 62410,
        achieved_at: "2026-12-10T10:00:00Z",
        rank: 1,
        total_players: 12,
        replay_path: "u/g1.bsv.gz",
        replay_size_bytes: 4096,
        verification_status: "verified",
      },
      {
        id: "s2",
        game_id: "unknown",
        score: 1200,
        achieved_at: "2026-12-09T10:00:00Z",
        rank: 5,
        total_players: 20,
        replay_path: null,
        replay_size_bytes: null,
        verification_status: "pending",
      },
    ];

    const enriched = enrichHighScores(raw, sampleGames);
    assert.equal(enriched[0].game_title, "Metal Slug");
    assert.equal(enriched[0].game_slug, "metal-slug");
    assert.equal(enriched[0].system, "neogeo");
    assert.ok(enriched[0].cover_url?.endsWith("/metal-slug.webp"));

    assert.equal(enriched[1].game_title, "Juego arcade");
    assert.equal(enriched[1].cover_url, null);
  });

  it("filterAndSortScores filters by query/status and sorts properly", () => {
    const raw: RawMyHighScoreRow[] = [
      {
        id: "s1",
        game_id: "g1",
        score: 62410,
        achieved_at: "2026-12-10T10:00:00Z",
        rank: 3,
        total_players: 12,
        replay_path: "r1",
        replay_size_bytes: 100,
        verification_status: "verified",
      },
      {
        id: "s2",
        game_id: "g2",
        score: 95000,
        achieved_at: "2026-12-11T10:00:00Z",
        rank: 1,
        total_players: 20,
        replay_path: null,
        replay_size_bytes: null,
        verification_status: "pending",
      },
    ];

    const enriched = enrichHighScores(raw, sampleGames);

    const verifiedOnly = filterAndSortScores(enriched, {
      query: "",
      status: "verified",
      sort: "recent",
    });
    assert.equal(verifiedOnly.length, 1);
    assert.equal(verifiedOnly[0].id, "s1");

    const byRank = filterAndSortScores(enriched, {
      query: "",
      status: "all",
      sort: "rank_asc",
    });
    assert.equal(byRank[0].id, "s2");

    const byQuery = filterAndSortScores(enriched, {
      query: "street",
      status: "all",
      sort: "score_desc",
    });
    assert.equal(byQuery.length, 1);
    assert.equal(byQuery[0].game_slug, "sf2ce");
  });

  it("enrichMatchHistory and filterMatches handle local vs netplay and summaries", () => {
    const raw: RawMyMatchRow[] = [
      {
        id: "m1",
        game_id: "g1",
        mode: "local",
        room_id: null,
        players_json: null,
        started_at: "2026-12-14T20:00:00Z",
        ended_at: "2026-12-14T20:03:34Z",
        duration_seconds: 214,
        score: 62410,
      },
      {
        id: "m2",
        game_id: "g2",
        mode: "netplay",
        room_id: "r1",
        players_json: [{ username: "a" }, { username: "b" }],
        started_at: "2026-12-14T21:00:00Z",
        ended_at: null,
        duration_seconds: 120,
        score: 0,
      },
    ];

    const enriched = enrichMatchHistory(raw, sampleGames);
    assert.equal(enriched[0].game_title, "Metal Slug");
    assert.equal(enriched[0].played_at, "2026-12-14T20:03:34Z");
    assert.equal(enriched[1].player_count, 2);
    assert.equal(enriched[1].played_at, "2026-12-14T21:00:00Z");

    const netplayOnly = filterMatches(enriched, { query: "", mode: "netplay" });
    assert.equal(netplayOnly.length, 1);
    assert.equal(netplayOnly[0].id, "m2");

    const summary = computeHistorySummary(enriched);
    assert.equal(summary.totalMatches, 2);
    assert.equal(summary.totalDurationSeconds, 334);
    assert.equal(summary.uniqueGamesCount, 2);
    assert.equal(summary.netplayCount, 1);
  });

  it("computeScoresSummary calculates KPIs accurately", () => {
    const raw: RawMyHighScoreRow[] = [
      {
        id: "s1",
        game_id: "g1",
        score: 62410,
        achieved_at: "2026-12-10T10:00:00Z",
        rank: 1,
        total_players: 12,
        replay_path: "r1",
        replay_size_bytes: 100,
        verification_status: "verified",
      },
      {
        id: "s2",
        game_id: "g2",
        score: 12000,
        achieved_at: "2026-12-11T10:00:00Z",
        rank: 2,
        total_players: 20,
        replay_path: null,
        replay_size_bytes: null,
        verification_status: "pending",
      },
    ];

    const summary = computeScoresSummary(enrichHighScores(raw, sampleGames));
    assert.equal(summary.totalRecords, 2);
    assert.equal(summary.verifiedCount, 1);
    assert.equal(summary.podiumCount, 2);
    assert.equal(summary.firstPlacesCount, 1);
    assert.equal(summary.bestScore, 62410);
  });

  it("formatRelativeDateEs formats recent timestamps cleanly", () => {
    const now = new Date("2026-12-15T12:00:00Z").getTime();
    assert.equal(formatRelativeDateEs("2026-12-15T11:59:30Z", now), "Hace un momento");
    assert.equal(formatRelativeDateEs("2026-12-15T11:45:00Z", now), "Hace 15m");
    assert.equal(formatRelativeDateEs("2026-12-15T09:00:00Z", now), "Hace 3h");
    assert.equal(formatRelativeDateEs("2026-12-14T10:00:00Z", now), "Ayer");
    assert.equal(formatRelativeDateEs("2026-12-12T10:00:00Z", now), "Hace 3d");
  });
});
