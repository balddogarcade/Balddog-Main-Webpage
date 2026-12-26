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

  it("exposes authenticated SELECT policy on public.game_review_votes", () => {
    const sql = findLatestMigrationDefining("ON public.game_review_votes");
    assert.ok(sql.includes("FOR SELECT"), "Missing FOR SELECT policy on game_review_votes");
    assert.ok(sql.includes("user_id = auth.uid()"), "Missing user_id = auth.uid() guard");
  });

  it("keeps defensive ELSE MILESTONE_NOT_REACHED guard in unlock_cosmetic", () => {
    const sql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.unlock_cosmetic(");
    assert.ok(
      /ELSE\s+RAISE EXCEPTION 'MILESTONE_NOT_REACHED';/i.test(sql),
      "Missing defensive ELSE RAISE EXCEPTION 'MILESTONE_NOT_REACHED' in unlock_cosmetic"
    );
  });

  it("guards update_my_collection and delete_my_collection against official collections", () => {
    const updateSql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.update_my_collection(");
    const deleteSql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.delete_my_collection(");
    assert.ok(updateSql.includes("is_official = false"), "update_my_collection must guard is_official = false");
    assert.ok(deleteSql.includes("is_official = false"), "delete_my_collection must guard is_official = false");
  });

  it("exposes recent_ranks and last_downloaded_at inside get_arcade_pulse", () => {
    const sql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.get_arcade_pulse(");
    assert.ok(sql.includes("'recent_ranks'"), "Missing recent_ranks in get_arcade_pulse");
    assert.ok(sql.includes("last_downloaded_at"), "Missing last_downloaded_at ordering in get_arcade_pulse");
    assert.ok(sql.includes("UNION ALL"), "Missing UNION ALL unified recent_medals in get_arcade_pulse");
  });

  it("defines public.get_gotw_history RPC for closed GOTW podiums", () => {
    const sql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.get_gotw_history(");
    assert.ok(sql.includes("status = 'closed'"), "Missing closed weeks filter in get_gotw_history");
    assert.ok(sql.includes("GRANT EXECUTE ON FUNCTION public.get_gotw_history("), "Missing GRANT EXECUTE");
  });

  it("hardens claim_mission_reward with server-side catalog, period and progress checks", () => {
    const sql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.claim_mission_reward(");
    assert.ok(sql.includes("UNKNOWN_MISSION_KEY"), "Missing UNKNOWN_MISSION_KEY guard");
    assert.ok(sql.includes("INVALID_MISSION_PERIOD"), "Missing INVALID_MISSION_PERIOD guard");
    assert.ok(sql.includes("MISSION_NOT_COMPLETED"), "Missing MISSION_NOT_COMPLETED guard");
    assert.ok(sql.includes("get_my_mission_progress("), "Missing server-side progress verification");
    assert.ok(sql.includes("daily_try_1cc"), "Missing canonical daily_try_1cc mission key");
  });

  it("computes exact ISO-week gap in record_weekly_activity before using freeze tokens", () => {
    const sql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.record_weekly_activity(");
    assert.ok(sql.includes("iso_week_monday("), "Missing iso_week_monday helper call");
    assert.ok(sql.includes("v_missed <= v_streak.freeze_tokens"), "Missing exact freeze token gap guard");
  });

  it("aligns weekly_gotw_entry and weekly_three_games in get_my_mission_progress", () => {
    const sql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.get_my_mission_progress(");
    assert.ok(sql.includes("v_active_gotw_game_id"), "weekly_gotw_entry must verify active GOTW game play/score");
    assert.ok(sql.includes("match_history"), "weekly_three_games must include match_history");
  });

  it("unifies get_games_1cc_difficulty_batch formula with get_game_1cc_difficulty", () => {
    const sql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.get_games_1cc_difficulty_batch(");
    assert.ok(sql.includes("total_play_seconds"), "Missing total_play_seconds weighting in batch formula");
    assert.ok(sql.includes("clears_1cc >= 3"), "Missing minimum clears_1cc >= 3 guard in batch formula");
    assert.ok(sql.includes("* 0.6 + rev_avg * 0.4"), "Batch formula must match 0.6/0.4 weighting");
  });

  it("caps 1CC mint_1cc rewards per game/day and globally in handle_high_score_rewards_and_notifications", () => {
    const sql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.handle_high_score_rewards_and_notifications()");
    assert.ok(sql.includes("200 - v_minted_today"), "Missing 200 AP/day UTC cap");
    assert.ok(sql.includes("account_type = 'user'"), "Must sum points_ledger where account_type = 'user'");
    assert.ok(sql.includes("NEW.game_id::text || ':' || v_today::text"), "Missing daily per-game idempotency key");
  });

  it("revokes direct anon/authenticated execute on record_referral_visit", () => {
    const sql = findLatestMigrationDefining("REVOKE ALL ON FUNCTION public.record_referral_visit(");
    assert.ok(sql.includes("anon"), "Must revoke from anon");
    assert.ok(sql.includes("authenticated"), "Must revoke from authenticated");
    assert.ok(sql.includes("TO service_role"), "Must grant execute to service_role");
  });

  it("restricts claim_my_referral to new accounts with zero high_scores", () => {
    const sql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.claim_my_referral(");
    assert.ok(sql.includes("interval '7 days'"), "Missing 7-day account age guard");
    assert.ok(sql.includes("FROM public.high_scores WHERE user_id = v_uid"), "Missing zero prior 1CC guard");
  });

  it("auto-hides replay_comments at 3 unique reports in report_content", () => {
    const sql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.report_content(");
    assert.ok(sql.includes("UPDATE public.replay_comments SET is_hidden = true"), "Missing replay_comments auto-hide");
  });
});
