import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  aggregateCountryCounts,
  aggregateGameCategories,
  aggregateRankCounts,
  buildPieSlices,
  normalizeDailyMatches,
} from "./ranking-stats-utils.ts";

const TEST_RANKS = [
  { title: "NOVATO", minPoints: 0, emoji: "🍼" },
  { title: "RETADOR", minPoints: 150, emoji: "🏹" },
  { title: "LUCHADOR", minPoints: 450, emoji: "✊" },
  { title: "MAESTRO", minPoints: 900, emoji: "🥋" },
];

describe("ranking-stats-utils", () => {
  it("aggregateCountryCounts normalizes codes, aggregates counts and groups tail into OTHER", () => {
    const result = aggregateCountryCounts(
      [
        { country_code: "ar", count: 10 },
        { country_code: "CL", count: 5 },
        { country_code: "mx", count: 3 },
        { country_code: "xx_invalid", count: 2 },
        { country_code: null, count: 1 },
      ],
      { AR: "Argentina", CL: "Chile", MX: "México" },
      2
    );

    assert.equal(result.length, 3);
    assert.deepEqual(
      result.map((r) => [r.key, r.label, r.value]),
      [
        ["AR", "Argentina", 10],
        ["CL", "Chile", 5],
        ["OTHER", "Otros", 6],
      ]
    );
  });

  it("aggregateRankCounts classifies player points into rank tiers in order", () => {
    const result = aggregateRankCounts([0, 149, 150, 450, 500, 1200], TEST_RANKS);

    assert.deepEqual(
      result.map((r) => [r.key, r.value, r.meta]),
      [
        ["NOVATO", 2, "🍼"],
        ["RETADOR", 1, "🏹"],
        ["LUCHADOR", 2, "✊"],
        ["MAESTRO", 1, "🥋"],
      ]
    );
  });

  it("aggregateGameCategories groups by genre and handles missing genres", () => {
    const result = aggregateGameCategories([
      { genre: "Fighter" },
      { genre: "Fighter" },
      { genre: "Beat 'Em Up" },
      { genre: null },
    ]);

    assert.deepEqual(
      result.map((r) => [r.key, r.value]),
      [
        ["Fighter", 2],
        ["Beat 'Em Up", 1],
        ["Sin categoría", 1],
      ]
    );
  });

  it("buildPieSlices computes percentages summing to 100 and angles to 360", () => {
    const slices = buildPieSlices([
      { key: "A", label: "A", value: 1, color: "#FF2A85" },
      { key: "B", label: "B", value: 3, color: "#FF8A00" },
    ]);

    assert.equal(slices.length, 2);
    assert.equal(slices[0].percentage, 25);
    assert.equal(slices[1].percentage, 75);
    assert.equal(slices[0].startAngle, 0);
    assert.equal(slices[0].endAngle, 90);
    assert.equal(slices[1].startAngle, 90);
    assert.equal(slices[1].endAngle, 360);
  });

  it("normalizeDailyMatches fills missing dates with zero across the requested window", () => {
    const ref = new Date("2026-12-02T12:00:00Z");
    const result = normalizeDailyMatches(
      [
        { date: "2026-11-30", count: 14 },
        { date: "2026-12-02", count: 27 },
      ],
      4,
      ref
    );

    assert.deepEqual(
      result.map((d) => [d.date, d.label, d.count]),
      [
        ["2026-11-29", "29/11", 0],
        ["2026-11-30", "30/11", 14],
        ["2026-12-01", "01/12", 0],
        ["2026-12-02", "02/12", 27],
      ]
    );
  });
});
