"use client";

import * as React from "react";
import { Globe, Loader2 } from "lucide-react";
import { getCommonCountries, CountryFlag } from "@/components/country-flag";
import { useTranslation } from "@/components/i18n/locale-context";
import { ArcadeLineChart } from "@/components/charts/arcade-line-chart";
import { ArcadePieChart } from "@/components/charts/arcade-pie-chart";
import { ARCADE_RANKS } from "@/lib/arcade-profile";
import { recordNonFatal } from "@/lib/diagnostics";
import {
  aggregateCountryCounts,
  aggregateGameCategories,
  aggregateRankCounts,
  normalizeDailyMatches,
  type DailyMatchPoint,
  type PieChartItem,
  type PlatformStatisticsResponse,
} from "@/lib/ranking-stats-utils";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CatalogGameSummary } from "@/types/game";

interface LeaderboardFallbackRow {
  country_code: string | null;
  global_points: number | null;
}

export function PlatformStatsTab({ games }: { games: CatalogGameSummary[] }) {
  const { locale, t } = useTranslation();
  const countryLabels = React.useMemo(
    () =>
      Object.fromEntries(
        getCommonCountries(locale).filter((c) => c.code).map((c) => [c.code, c.label])
      ),
    [locale]
  );
  const [loading, setLoading] = React.useState(true);
  const [countryItems, setCountryItems] = React.useState<PieChartItem[]>([]);
  const [rankItems, setRankItems] = React.useState<PieChartItem[]>([]);
  const [dailyMatches, setDailyMatches] = React.useState<DailyMatchPoint[]>([]);

  const categoryItems = React.useMemo(
    () => aggregateGameCategories(games),
    [games]
  );

  React.useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();

    async function loadStats() {
      setLoading(true);
      try {
        const { data, error } = await supabase.rpc("get_platform_statistics", {
          p_days: 30,
        });

        if (!error && data && typeof data === "object") {
          const payload = data as PlatformStatisticsResponse;
          if (!active) return;

          setCountryItems(
            aggregateCountryCounts(
              Array.isArray(payload.countries) ? payload.countries : [],
              countryLabels
            )
          );
          setRankItems(
            aggregateRankCounts(
              Array.isArray(payload.player_points) ? payload.player_points : [],
              ARCADE_RANKS
            )
          );
          setDailyMatches(
            Array.isArray(payload.daily_matches) && payload.daily_matches.length > 0
              ? normalizeDailyMatches(payload.daily_matches, 30)
              : []
          );
          return;
        }

        // Fallback si get_platform_statistics aún no existe en Supabase
        const { data: lbData, error: lbError } = await supabase.rpc(
          "get_global_leaderboard"
        );
        if (lbError) throw lbError;

        if (!active) return;
        const rows = Array.isArray(lbData)
          ? (lbData as LeaderboardFallbackRow[])
          : [];

        setCountryItems(
          aggregateCountryCounts(
            rows.map((r) => ({ country_code: r.country_code })),
            countryLabels
          )
        );
        setRankItems(
          aggregateRankCounts(
            rows.map((r) => r.global_points ?? 0),
            ARCADE_RANKS
          )
        );
        setDailyMatches([]);
      } catch (err) {
        recordNonFatal(err, { area: "rankings", action: "load_platform_stats" });
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadStats();
    return () => {
      active = false;
    };
  }, [countryLabels]);

  if (loading) {
    return (
      <div className="py-12 flex justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-arcade-magenta" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ArcadePieChart
          title={t.rankings.statsCountriesTitle}
          subtitle={t.rankings.statsCountriesSub}
          items={countryItems}
          valueSuffix={locale === "en" ? "players" : "jugadores"}
          renderIcon={(item) =>
            item.key !== "UNKNOWN" && item.key !== "OTHER" ? (
              <CountryFlag code={item.key} />
            ) : (
              <Globe className="h-3.5 w-3.5 text-muted-gray shrink-0" />
            )
          }
          emptyMessage={t.rankings.statsCountriesEmpty}
        />

        <ArcadePieChart
          title={t.rankings.statsRanksTitle}
          subtitle={t.rankings.statsRanksSub}
          items={rankItems}
          valueSuffix={locale === "en" ? "players" : "jugadores"}
          renderIcon={(item) =>
            item.meta ? (
              <span className="text-xs leading-none shrink-0" aria-hidden="true">
                {item.meta}
              </span>
            ) : null
          }
          emptyMessage={t.rankings.statsRanksEmpty}
        />

        <ArcadePieChart
          title={t.rankings.statsCategoriesTitle}
          subtitle={t.rankings.statsCategoriesSub}
          items={categoryItems}
          valueSuffix={locale === "en" ? "games" : "juegos"}
          emptyMessage={t.rankings.statsCategoriesEmpty}
        />
      </div>

      <div className="w-full">
        <ArcadeLineChart
          title={t.rankings.statsDailyTitle}
          subtitle={t.rankings.statsDailySub}
          data={dailyMatches}
          emptyMessage={t.rankings.statsDailyEmpty}
        />
      </div>
    </div>
  );
}
