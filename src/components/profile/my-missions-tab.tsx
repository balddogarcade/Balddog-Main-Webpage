"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { MissionCard } from "@/components/missions/mission-card";
import { StreakBadge } from "@/components/ui/streak-badge";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { getExpansionDictionary } from "@/i18n/expansion";
import type { Locale } from "@/i18n/config";
import { getActiveDailyMissions, getActiveWeeklyMissions } from "@/lib/missions";
import { getIsoWeekKey, isStreakSafeThisWeek } from "@/lib/streaks";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function MyMissionsTab({
  userId,
  locale = "es",
}: {
  userId: string;
  locale?: Locale;
}) {
  const t = getExpansionDictionary(locale).missions;
  const [loading, setLoading] = React.useState(true);
  const [claimedKeys, setClaimedKeys] = React.useState<Set<string>>(new Set());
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
        const [claimsRes, streakRes] = await Promise.all([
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
        ]);

        if (!active) return;
        if (!claimsRes.error && Array.isArray(claimsRes.data)) {
          setClaimedKeys(
            new Set(claimsRes.data.map((r) => `${r.mission_key}:${r.period_key}`))
          );
        }
        if (!streakRes.error && streakRes.data) {
          setStreak({
            current_weeks: Number(streakRes.data.current_weeks ?? 0),
            freeze_tokens: Number(streakRes.data.freeze_tokens ?? 0),
            last_active_iso_week: streakRes.data.last_active_iso_week ?? null,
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
  }, [userId, utcDate, isoWeek]);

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
        <StreakBadge
          currentWeeks={streak.current_weeks}
          freezeTokens={streak.freeze_tokens}
          isSafeThisWeek={isStreakSafeThisWeek(streak.last_active_iso_week)}
          locale={locale}
        />
      </div>

      <section className="space-y-3">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-arcade-magenta">
          {t.dailyTitle} · {utcDate}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {daily.map((m) => (
            <MissionCard
              key={m.key}
              mission={m}
              locale={locale}
              claimed={claimedKeys.has(`${m.key}:${utcDate}`)}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-arcade-cyan">
          {t.weeklyTitle} · {isoWeek}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {weekly.map((m) => (
            <MissionCard
              key={m.key}
              mission={m}
              locale={locale}
              claimed={claimedKeys.has(`${m.key}:${isoWeek}`)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
