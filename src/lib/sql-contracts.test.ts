import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const MIGRATIONS_DIR = path.join(process.cwd(), "supabase", "migrations");

function findLatestMigrationDefining(pattern: string): string {
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .reverse();

  for (const file of files) {
    const content = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
    if (content.includes(pattern)) return content;
  }
  throw new Error(`No migration found matching: ${pattern}`);
}

describe("SQL & RPC regression contracts", () => {
  it("keeps settle_matching_bounties and leader_last_active_at inside handle_high_score_rewards_and_notifications", () => {
    const sql = findLatestMigrationDefining(
      "CREATE OR REPLACE FUNCTION public.handle_high_score_rewards_and_notifications()"
    );
    assert.ok(sql.includes("settle_matching_bounties"), "Missing settle_matching_bounties call");
    assert.ok(sql.includes("leader_last_active_at"), "Missing leader_last_active_at refresh");
  });

  it("keeps anti-self-claim guard inside settle_matching_bounties", () => {
    const sql = findLatestMigrationDefining(
      "CREATE OR REPLACE FUNCTION public.settle_matching_bounties("
    );
    assert.ok(sql.includes("creator_id <> p_winner_id"), "Missing creator self-claim guard");
  });

  it("calls ledger_trace_lifecycle (never trace_points_lifecycle) from MyPointsTab", () => {
    const source = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "profile", "my-points-tab.tsx"),
      "utf8"
    );
    assert.ok(source.includes('"ledger_trace_lifecycle"'));
    assert.ok(!source.includes("trace_points_lifecycle"));
  });
});
