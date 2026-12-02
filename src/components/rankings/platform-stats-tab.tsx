"use client";

import * as React from "react";
import { Globe, Loader2 } from "lucide-react";
import { COMMON_COUNTRIES, CountryFlag } from "@/components/country-flag";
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
import type { PublicGame } from "@/types/game";

const COUNTRY_LABELS: Record<string, string> = Object.fromEntries(
  COMMON_COUNTRIES.filter((c) => c.code).map((c) => [c.code, c.label])
);

interface LeaderboardFallbackRow {
  country_code: string | null;
  global_points: number | null;
}

export function PlatformStatsTab({ games }: { games: PublicGame[] }) {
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
              COUNTRY_LABELS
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
            COUNTRY_LABELS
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
  }, []);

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
          title="Jugadores por País"
          subtitle="Distribución global por bandera"
          items={countryItems}
          valueSuffix="jugadores"
          renderIcon={(item) =>
            item.key !== "UNKNOWN" && item.key !== "OTHER" ? (
              <CountryFlag code={item.key} />
            ) : (
              <Globe className="h-3.5 w-3.5 text-muted-gray shrink-0" />
            )
          }
          emptyMessage="Aún no hay jugadores registrados con país."
        />

        <ArcadePieChart
          title="Rangos de Jugadores"
          subtitle="Distribución por nivel Arcade"
          items={rankItems}
          valueSuffix="jugadores"
          renderIcon={(item) =>
            item.meta ? (
              <span className="text-xs leading-none shrink-0" aria-hidden="true">
                {item.meta}
              </span>
            ) : null
          }
          emptyMessage="Aún no hay datos de rangos disponibles."
        />

        <ArcadePieChart
          title="Juegos por Categoría"
          subtitle="Catálogo público por género"
          items={categoryItems}
          valueSuffix="juegos"
          emptyMessage="No hay juegos categorizados en el catálogo."
        />
      </div>

      <div className="w-full">
        <ArcadeLineChart
          title="Partidas Diarias"
          subtitle="Actividad global de los últimos 30 días"
          data={dailyMatches}
          emptyMessage="Aún no hay historial diario de partidas disponible."
        />
      </div>
    </div>
  );
}
