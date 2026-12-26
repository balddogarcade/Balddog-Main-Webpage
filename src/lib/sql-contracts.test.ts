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

  it("revokes anon/authenticated execute on record_weekly_activity and auto_succeed_inactive_leaders_detailed", () => {
    const weeklySql = findLatestMigrationDefining("REVOKE ALL ON FUNCTION public.record_weekly_activity(");
    assert.ok(weeklySql.includes("anon") && weeklySql.includes("authenticated") && weeklySql.includes("service_role"));
    const succSql = findLatestMigrationDefining("REVOKE ALL ON FUNCTION public.auto_succeed_inactive_leaders_detailed()");
    assert.ok(succSql.includes("anon") && succSql.includes("authenticated") && succSql.includes("service_role"));
  });

  it("requires real weekly match/score activity in record_my_weekly_activity", () => {
    const sql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.record_my_weekly_activity()");
    assert.ok(sql.includes("ACTIVITY_REQUIRED"), "Missing ACTIVITY_REQUIRED guard");
    assert.ok(sql.includes("match_history") && sql.includes("high_scores"), "Must verify match_history or high_scores");
  });

  it("checks ledger_mint_points idempotent flag before incrementing clan power", () => {
    const sql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.handle_high_score_rewards_and_notifications()");
    assert.ok(sql.includes("v_mint_res->>'idempotent'"), "Must check idempotent flag before updating clan power");
  });

  it("removes play_session_3min self-reporting and relies strictly on match_history", () => {
    const evSql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.record_mission_event(");
    assert.ok(evSql.includes("('share_link', 'roulette_spin')"), "record_mission_event must restrict allowlist to share_link and roulette_spin");
    const progSql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.get_my_mission_progress(");
    assert.ok(!progSql.includes("event_type = 'play_session_3min'"), "get_my_mission_progress must not trust self-reported play_session_3min");
    assert.ok(progSql.includes("duration_seconds, 0) >= 180"), "Must verify match_history duration >= 180");
  });

  it("enforces atomic 50-member clan cap and notifies on join request review", () => {
    const capSql = findLatestMigrationDefining("trg_clan_members_enforce_max_50");
    assert.ok(capSql.includes("FOR UPDATE"), "Must lock parent clan row for concurrency safety");
    assert.ok(capSql.includes("CLAN_FULL"), "Must raise CLAN_FULL at 50 members");
    const revSql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.review_clan_request(");
    assert.ok(revSql.includes("INSERT INTO public.notifications"), "review_clan_request must emit notification");
  });

  it("allows solo clan leader to disband and notifies officers on join requests", () => {
    const leaveSql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.leave_clan()");
    assert.ok(leaveSql.includes("disbanded"), "leave_clan must support solo leader disband");
    assert.ok(leaveSql.includes("v_member_count > 1"), "leave_clan must still block multi-member leader exit");
    const joinSql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.join_or_request_clan(");
    assert.ok(joinSql.includes("clan_join_request"), "join_or_request_clan must notify leader/officers");
  });

  it("allows owner deletes on game_reviews and replay_comments and locks _ensure_user_point_balance", () => {
    const delSql = findLatestMigrationDefining("CREATE OR REPLACE FUNCTION public.delete_my_game_review(");
    assert.ok(delSql.includes("user_id = v_uid"), "delete_my_game_review must scope to owner");
    assert.ok(delSql.includes("FOR DELETE"), "Missing FOR DELETE policy on replay_comments");
    const balSql = findLatestMigrationDefining("REVOKE ALL ON FUNCTION public._ensure_user_point_balance(");
    assert.ok(balSql.includes("anon") && balSql.includes("authenticated") && balSql.includes("service_role"));
  });

  it("revokes public execute on cleanup_stale_rooms and anon execute on authenticated expansion rpcs", () => {
    const cleanupSql = findLatestMigrationDefining("REVOKE ALL ON FUNCTION public.cleanup_stale_rooms()");
    assert.ok(cleanupSql.includes("PUBLIC, anon, authenticated"), "Must revoke PUBLIC, anon, authenticated");
    assert.ok(cleanupSql.includes("TO service_role"), "Must grant execute to service_role");

    const aclSql = findLatestMigrationDefining("v_targets text[]");
    assert.ok(aclSql.includes("create_bounty") && aclSql.includes("cast_gotw_vote"), "Missing target RPCs in ACL hardening");
    assert.ok(aclSql.includes("TO authenticated, service_role"), "Must grant authenticated, service_role");
  });

  it("allows toggling is_public in update_my_collection while dropping old 3-arg overload", () => {
    const sql = findLatestMigrationDefining("p_is_public boolean DEFAULT NULL");
    assert.ok(sql.includes("DROP FUNCTION IF EXISTS public.update_my_collection(uuid, text, text);"));
    assert.ok(sql.includes("is_public = COALESCE(p_is_public, is_public)"));
    assert.ok(sql.includes("is_official = false"));
    assert.ok(sql.includes("FROM PUBLIC, anon") && sql.includes("TO authenticated, service_role"));
  });

  it("revokes PUBLIC and anon execute on legacy social and room rpcs", () => {
    const sql = findLatestMigrationDefining("v_legacy_targets text[]");
    assert.ok(sql.includes("remove_follower"), "Missing remove_follower");
    assert.ok(sql.includes("create_web_room"), "Missing create_web_room");
    assert.ok(sql.includes("update_room_slot"), "Missing update_room_slot");
    assert.ok(sql.includes("FROM PUBLIC, anon;"), "Must revoke PUBLIC, anon");
    assert.ok(sql.includes("TO authenticated, service_role;"), "Must grant authenticated, service_role");
  });

  it("persists show_live_presence through update_my_profile, AuthContext, and MyProfileView draft", () => {
    const sql = findLatestMigrationDefining("p_show_live_presence boolean");
    assert.ok(sql.includes("DROP FUNCTION IF EXISTS public.update_my_profile(text, text, text, text, boolean, jsonb);"));
    assert.ok(sql.includes("show_live_presence = case"));
    assert.ok(sql.includes("FROM PUBLIC, anon") && sql.includes("TO authenticated, service_role"));

    const authSrc = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "auth", "auth-context.tsx"),
      "utf8"
    );
    assert.ok(authSrc.includes("show_live_presence?: boolean;"));
    assert.ok(
      (authSrc.match(/show_live_presence,social_links/g) ?? []).length >= 2,
      "Both profile select queries in AuthContext must select show_live_presence"
    );

    const profileSrc = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "profile", "my-profile-view.tsx"),
      "utf8"
    );
    assert.ok(profileSrc.includes("p_show_live_presence: showLivePresence"));
    assert.ok(!profileSrc.includes('.from("profiles")\n                    .update('));
    assert.ok(!profileSrc.includes('.from("profiles").update('));
  });

  it("ensures exact-once GOTW discord announcement and reschedules pg_cron to 30 0 * * 1", () => {
    const sql = findLatestMigrationDefining("mark_gotw_week_announced");
    assert.ok(sql.includes("discord_announced_at timestamptz"));
    assert.ok(sql.includes("'needs_announcement', true"));
    assert.ok(sql.includes("'30 0 * * 1'"));
    assert.ok(sql.includes("TO service_role;"));

    const wfSrc = fs.readFileSync(
      path.join(process.cwd(), ".github", "workflows", "gotw-rollover.yml"),
      "utf8"
    );
    assert.ok(wfSrc.includes("needs_announcement == 'true'"));
    assert.ok(wfSrc.includes("mark_gotw_week_announced"));
  });

  it("drops direct write RLS policies on collections and content_reports", () => {
    const sql = findLatestMigrationDefining('DROP POLICY IF EXISTS "Owner manages collections"');
    assert.ok(sql.includes('DROP POLICY IF EXISTS "Owner manages collections" ON public.collections;'));
    assert.ok(sql.includes('DROP POLICY IF EXISTS "Users manage own reports" ON public.content_reports;'));
  });
});
