"use client";

import * as React from "react";
import { Check, Copy, Loader2, ShieldPlus, Share2 } from "lucide-react";
import { MissionCard } from "@/components/missions/mission-card";
import { StreakBadge } from "@/components/ui/streak-badge";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { useAuth } from "@/components/auth/auth-context";
import { getExpansionDictionary } from "@/i18n/expansion";
import type { Locale } from "@/i18n/config";
import { trackMissionEvent } from "@/lib/mission-events";
import { canBuyFreezeToken, getIsoWeekKey, isStreakSafeThisWeek } from "@/lib/streaks";
import {
  countClaimableMissions,
  getActiveDailyMissions,
  getActiveWeeklyMissions,
  type MissionTemplate,
} from "@/lib/missions";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function MyMissionsTab({
  userId,
  locale = "es",
  onClaimableChange,
}: {
  userId: string;
  locale?: Locale;
  onClaimableChange?: (count: number) => void;
}) {
  const isEn = locale === "en";
  const t = getExpansionDictionary(locale).missions;
  const { profile } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [claimedKeys, setClaimedKeys] = React.useState<Set<string>>(new Set());
  const [progressMap, setProgressMap] = React.useState<Record<string, number>>({});
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [buyingFreeze, setBuyingFreeze] = React.useState(false);
  const [copiedRef, setCopiedRef] = React.useState(false);
  const [refStats, setRefStats] = React.useState({ totalVisits: 0, total1cc: 0 });
  const [streak, setStreak] = React.useState({
    current_weeks: 0,
    freeze_tokens: 0,
    last_active_iso_week: null as string | null,
  });

  const utcDate = React.useMemo(() => new Date().toISOString().slice(0, 10), []);
  const isoWeek = React.useMemo(() => getIsoWeekKey(), []);
  const daily = React.useMemo(() => getActiveDailyMissions(utcDate), [utcDate]);
  const weekly = React.useMemo(() => getActiveWeeklyMissions(isoWeek), [isoWeek]);

  React.useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const supabase = getSupabaseBrowserClient();
        const [claimsRes, streakRes, progRes] = await Promise.all([
          supabase
            .from("user_mission_claims")
            .select("mission_key, period_key")
            .eq("user_id", userId)
            .in("period_key", [utcDate, isoWeek]),
          supabase
            .from("user_streaks")
            .select("current_weeks, freeze_tokens, last_active_iso_week")
            .eq("user_id", userId)
            .maybeSingle(),
          supabase.rpc("get_my_mission_progress", {
            p_utc_date: utcDate,
            p_iso_week: isoWeek,
          }),
        ]);

        if (!active) return;
        const nextProgress =
          !progRes.error && progRes.data && typeof progRes.data === "object"
            ? (progRes.data as Record<string, number>)
            : {};
        const nextClaimed =
          !claimsRes.error && Array.isArray(claimsRes.data)
            ? new Set(claimsRes.data.map((r) => `${r.mission_key}:${r.period_key}`))
            : new Set<string>();
        if (!progRes.error && progRes.data && typeof progRes.data === "object") {
          setProgressMap(nextProgress);
        }
        if (!claimsRes.error && Array.isArray(claimsRes.data)) {
          setClaimedKeys(nextClaimed);
        }
        if (!progRes.error && !claimsRes.error) {
          onClaimableChange?.(
            countClaimableMissions(daily, weekly, utcDate, isoWeek, nextProgress, nextClaimed)
          );
        }
        if (!streakRes.error && streakRes.data) {
          setStreak({
            current_weeks: Number(streakRes.data.current_weeks ?? 0),
            freeze_tokens: Number(streakRes.data.freeze_tokens ?? 0),
            last_active_iso_week: streakRes.data.last_active_iso_week ?? null,
          });
        }
        const { count: ref1ccCount } = await supabase
          .from("user_referrals")
          .select("referred_user_id", { count: "exact", head: true })
          .eq("referrer_user_id", userId)
          .eq("first_1cc_rewarded", true);
        if (active) {
          setRefStats({
            totalVisits: Number(nextProgress.weekly_viral_visitor ?? 0),
            total1cc: Number(ref1ccCount ?? 0),
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [userId, utcDate, isoWeek, daily, weekly, onClaimableChange]);

  const handleClaim = async (mission: MissionTemplate, periodKey: string) => {
    setFeedback(null);
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("claim_mission_reward", {
      p_mission_key: mission.key,
      p_period_key: periodKey,
    });
    if (error) {
      const msg = error.message;
      setFeedback(
        msg.includes("MISSION_NOT_COMPLETED")
          ? isEn
            ? "Mission requirements are not completed yet."
            : "Aún no completas los requisitos de esta misión."
          : msg.includes("INVALID_MISSION_PERIOD")
            ? isEn
              ? "This mission period has expired. Reload to see active missions."
              : "El período de esta misión expiró. Recarga para ver las misiones activas."
            : msg.includes("DAILY_MISSION_CAP_REACHED")
              ? isEn
                ? "Daily mission cap reached (120 AP / UTC day)."
                : "Límite diario de misiones alcanzado (120 AP / día UTC)."
              : msg
      );
      return;
    }
    const nextClaimed = new Set(claimedKeys);
    nextClaimed.add(`${mission.key}:${periodKey}`);
    setClaimedKeys(nextClaimed);
    onClaimableChange?.(
      countClaimableMissions(daily, weekly, utcDate, isoWeek, progressMap, nextClaimed)
    );
    const reward = Number((data as { reward_ap?: number } | null)?.reward_ap ?? mission.rewardAp);
    setFeedback(
      isEn ? `Claimed +${reward} AP!` : `¡Reclamaste +${reward} AP!`
    );
  };

  const handleBuyFreeze = async () => {
    setFeedback(null);
    setBuyingFreeze(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase.rpc("purchase_streak_freeze");
      if (error) {
        setFeedback(
          error.message.includes("INSUFFICIENT_AP")
            ? isEn ? "Insufficient AP balance (80 AP required)." : "Saldo insuficiente (requiere 80 AP)."
            : error.message
        );
        return;
      }
      const nextTokens = Number((data as { freeze_tokens?: number } | null)?.freeze_tokens ?? streak.freeze_tokens + 1);
      setStreak((prev) => ({ ...prev, freeze_tokens: nextTokens }));
      setFeedback(
        isEn ? "Streak Freeze shield purchased!" : "¡Escudo de racha adquirido!"
      );
    } finally {
      setBuyingFreeze(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 bg-carbon border border-charcoal">
        <Loader2 className="h-5 w-5 animate-spin text-muted-gray" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-pure-white">
            {t.title}
          </h2>
          <InfoTooltip title={t.tooltipTitle} content={t.tooltipBody} />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <StreakBadge
            currentWeeks={streak.current_weeks}
            freezeTokens={streak.freeze_tokens}
            isSafeThisWeek={isStreakSafeThisWeek(streak.last_active_iso_week)}
            locale={locale}
          />
          {canBuyFreezeToken(streak.freeze_tokens) && (
            <button
              type="button"
              disabled={buyingFreeze}
              onClick={() => void handleBuyFreeze()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-obsidian border border-arcade-cyan/50 hover:border-arcade-cyan text-arcade-cyan font-mono text-[11px] uppercase rounded-none cursor-pointer disabled:opacity-50"
            >
              <ShieldPlus className="h-3.5 w-3.5" aria-hidden="true" />
              {isEn ? "Buy Shield (80 AP)" : "Comprar Escudo (80 AP)"}
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="bg-carbon border border-arcade-amber/50 px-3.5 py-2 text-xs font-mono text-arcade-amber">
          {feedback}
        </div>
      )}

      <section className="space-y-3">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-arcade-magenta">
          {t.dailyTitle} · {utcDate}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {daily.map((m) => {
            const isClaimed = claimedKeys.has(`${m.key}:${utcDate}`);
            const realProg = isClaimed ? m.target : Number(progressMap[m.key] ?? 0);
            return (
              <MissionCard
                key={m.key}
                mission={m}
                locale={locale}
                claimed={isClaimed}
                progress={realProg}
                onClaim={!isClaimed && realProg >= m.target ? () => void handleClaim(m, utcDate) : undefined}
              />
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-arcade-cyan">
          {t.weeklyTitle} · {isoWeek}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {weekly.map((m) => {
            const isClaimed = claimedKeys.has(`${m.key}:${isoWeek}`);
            const realProg = isClaimed ? m.target : Number(progressMap[m.key] ?? 0);
            return (
              <MissionCard
                key={m.key}
                mission={m}
                locale={locale}
                claimed={isClaimed}
                progress={realProg}
                onClaim={!isClaimed && realProg >= m.target ? () => void handleClaim(m, isoWeek) : undefined}
              />
            );
          })}
        </div>
      </section>

      {profile?.username && (
        <section className="bg-carbon border border-arcade-amber/40 p-4 space-y-3 rounded-none">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 font-display text-sm font-bold uppercase text-pure-white">
              <Share2 className="h-4 w-4 text-arcade-amber" aria-hidden="true" />
              {isEn ? "Invite & Earn AP" : "Invita y Gana AP"}
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px] text-silver-gray tabular-nums">
              <span>
                {isEn ? "1CC Referrals" : "Referidos 1CC"}:{" "}
                <strong className="text-emerald-400">{refStats.total1cc}</strong>
              </span>
              <span>
                {isEn ? "Weekly visit" : "Visita semanal"}:{" "}
                <strong className="text-arcade-amber">{refStats.totalVisits > 0 ? "✓" : "0"}</strong>
              </span>
            </div>
          </div>
          <p className="text-xs text-muted-gray">
            {isEn
              ? "Earn +10 AP per unique daily visit (up to 5/day) plus +25 AP when your referred friend logs their first 1CC run!"
              : "Gana +10 AP por visita única diaria (máx. 5/día) más +25 AP cuando tu amigo referido logre su primer 1CC."}
          </p>
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={`https://bald.dog/?ref=${encodeURIComponent(profile.username)}`}
              className="flex-1 bg-obsidian border border-charcoal px-3 py-2 font-mono text-xs text-silver-gray rounded-none"
            />
            <button
              type="button"
              onClick={() => {
                const url = `https://bald.dog/?ref=${encodeURIComponent(profile.username!)}`;
                void navigator.clipboard?.writeText(url);
                trackMissionEvent("share_link", { source: "referral_card" });
                setCopiedRef(true);
                window.setTimeout(() => setCopiedRef(false), 2000);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-arcade-amber text-pure-black font-display text-xs font-bold uppercase rounded-none cursor-pointer"
            >
              {copiedRef ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedRef ? (isEn ? "Copied" : "Copiado") : isEn ? "Copy" : "Copiar"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
