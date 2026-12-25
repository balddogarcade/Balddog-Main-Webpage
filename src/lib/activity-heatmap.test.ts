import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildActivityHeatmapData } from "./activity-heatmap.ts";

describe("buildActivityHeatmapData", () => {
  const now = new Date("2026-12-25T15:00:00Z");

  it("returns empty cells and zero streaks when timestamps are empty", () => {
    const data = buildActivityHeatmapData({ timestamps: [], weeks: 4, now });
    assert.equal(data.cells.length, 28);
    assert.equal(data.currentStreak, 0);
    assert.equal(data.longestStreak, 0);
    assert.equal(data.activeDays, 0);
    assert.equal(data.totalEvents, 0);
    assert.equal(data.cells[data.cells.length - 1].date, "2026-12-25");
  });

  it("computes current and longest streaks including multiple events per day", () => {
    const data = buildActivityHeatmapData({
      timestamps: [
        // Current 3-day streak ending today (Dec 23, 24, 25)
        "2026-12-25T10:00:00Z",
        "2026-12-25T11:00:00Z",
        "2026-12-25T12:00:00Z",
        "2026-12-25T13:00:00Z",
        "2026-12-25T14:00:00Z", // 5 events -> level 4
        "2026-12-24T12:00:00Z",
        "2026-12-24T13:00:00Z", // 2 events -> level 2
        "2026-12-23T12:00:00Z", // 1 event -> level 1
        // Earlier 4-day streak (Dec 10-13)
        "2026-12-10T08:00:00Z",
        "2026-12-11T08:00:00Z",
        "2026-12-12T08:00:00Z",
        "2026-12-13T08:00:00Z",
        null,
        "not-a-date",
      ],
      weeks: 4,
      now,
    });

    assert.equal(data.currentStreak, 3);
    assert.equal(data.longestStreak, 4);
    assert.equal(data.activeDays, 7);
    assert.equal(data.totalEvents, 12);
    assert.equal(data.cells[data.cells.length - 1].level, 4);
    assert.equal(data.cells[data.cells.length - 2].level, 2);
    assert.equal(data.cells[data.cells.length - 3].level, 1);
  });

  it("keeps current streak alive when last activity was yesterday", () => {
    const data = buildActivityHeatmapData({
      timestamps: ["2026-12-24T12:00:00Z", "2026-12-23T12:00:00Z"],
      weeks: 4,
      now,
    });
    assert.equal(data.currentStreak, 2);
    assert.equal(data.longestStreak, 2);
  });

  it("resets current streak when gap exceeds 1 day", () => {
    const data = buildActivityHeatmapData({
      timestamps: ["2026-12-22T12:00:00Z", "2026-12-21T12:00:00Z"],
      weeks: 4,
      now,
    });
    assert.equal(data.currentStreak, 0);
    assert.equal(data.longestStreak, 2);
  });
});
