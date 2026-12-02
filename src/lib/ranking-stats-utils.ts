import type { ArcadeRank } from "@/lib/arcade-profile";
import type { PublicGame } from "@/types/game";

export interface PieChartItem {
  key: string;
  label: string;
  value: number;
  color: string;
  meta?: string;
}

export interface PieSlice extends PieChartItem {
  percentage: number;
  startAngle: number;
  endAngle: number;
}

export interface DailyMatchPoint {
  date: string;
  label: string;
  count: number;
}

export interface CountryCountInput {
  country_code?: string | null;
  count?: number;
}

export interface PlatformStatisticsResponse {
  countries?: Array<{ country_code: string | null; count: number }>;
  player_points?: number[];
  daily_matches?: Array<{ date: string; count: number }>;
}

export const ARCADE_CHART_PALETTE = [
  "#FF2A85", // arcade-magenta
  "#FF8A00", // arcade-amber
  "#10B981", // emerald
  "#38BDF8", // sky
  "#A855F7", // purple
  "#FACC15", // yellow
  "#FB7185", // rose
  "#2DD4BF", // teal
] as const;

const NEUTRAL_SLICE_COLOR = "#64748B";

function groupTail(
  items: Array<{ key: string; label: string; value: number; meta?: string }>,
  maxSlices: number
): Array<{ key: string; label: string; value: number; meta?: string }> {
  if (items.length <= maxSlices) {
    return items;
  }
  const head = items.slice(0, maxSlices);
  const tailSum = items.slice(maxSlices).reduce((sum, item) => sum + item.value, 0);
  if (tailSum <= 0) {
    return head;
  }
  return [
    ...head,
    {
      key: "OTHER",
      label: "Otros",
      value: tailSum,
    },
  ];
}

export function normalizeCountryCode(code?: string | null): string {
  const clean = code?.trim().toUpperCase() ?? "";
  return /^[A-Z]{2}$/.test(clean) ? clean : "UNKNOWN";
}

export function aggregateCountryCounts(
  entries: readonly CountryCountInput[],
  countryLabels: Readonly<Record<string, string>> = {},
  maxSlices = 7
): PieChartItem[] {
  const counts = new Map<string, number>();

  for (const entry of entries) {
    const code = normalizeCountryCode(entry.country_code);
    const weight =
      typeof entry.count === "number" && Number.isFinite(entry.count) && entry.count > 0
        ? Math.floor(entry.count)
        : entry.count === 0
          ? 0
          : 1;
    if (weight <= 0) continue;
    counts.set(code, (counts.get(code) ?? 0) + weight);
  }

  const sorted = Array.from(counts.entries())
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      if (a[0] === "UNKNOWN") return 1;
      if (b[0] === "UNKNOWN") return -1;
      return a[0].localeCompare(b[0]);
    })
    .map(([code, value]) => ({
      key: code,
      label:
        code === "UNKNOWN"
          ? "Sin país"
          : countryLabels[code] || code,
      value,
    }));

  return assignSliceColors(groupTail(sorted, maxSlices));
}

export function aggregateRankCounts(
  pointsList: readonly number[],
  ranks: readonly ArcadeRank[]
): PieChartItem[] {
  if (ranks.length === 0) return [];

  const counts = new Map<string, number>();
  for (const rank of ranks) {
    counts.set(rank.title, 0);
  }

  for (const rawPoints of pointsList) {
    const points = Number.isFinite(rawPoints) ? Math.max(0, rawPoints) : 0;
    let matched = ranks[0];
    for (const rank of ranks) {
      if (points >= rank.minPoints) {
        matched = rank;
      }
    }
    counts.set(matched.title, (counts.get(matched.title) ?? 0) + 1);
  }

  const items = ranks
    .map((rank) => ({
      key: rank.title,
      label: rank.title,
      value: counts.get(rank.title) ?? 0,
      meta: rank.emoji,
    }))
    .filter((item) => item.value > 0);

  return assignSliceColors(items);
}

export function aggregateGameCategories(
  games: readonly Pick<PublicGame, "genre">[],
  maxSlices = 7
): PieChartItem[] {
  const counts = new Map<string, number>();

  for (const game of games) {
    const genre = game.genre?.trim() || "Sin categoría";
    counts.set(genre, (counts.get(genre) ?? 0) + 1);
  }

  const sorted = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([genre, value]) => ({
      key: genre,
      label: genre,
      value,
    }));

  return assignSliceColors(groupTail(sorted, maxSlices));
}

export function assignSliceColors(
  items: readonly { key: string; label: string; value: number; meta?: string }[],
  palette: readonly string[] = ARCADE_CHART_PALETTE
): PieChartItem[] {
  let colorIndex = 0;
  return items.map((item) => {
    if (item.key === "OTHER" || item.key === "UNKNOWN") {
      return { ...item, color: NEUTRAL_SLICE_COLOR };
    }
    const color = palette[colorIndex % palette.length];
    colorIndex += 1;
    return { ...item, color };
  });
}

export function buildPieSlices(items: readonly PieChartItem[]): PieSlice[] {
  const valid = items.filter((item) => item.value > 0);
  const total = valid.reduce((sum, item) => sum + item.value, 0);
  if (total <= 0) return [];

  let currentAngle = 0;
  return valid.map((item, idx) => {
    const percentage = (item.value / total) * 100;
    const sweep = idx === valid.length - 1 ? 360 - currentAngle : (item.value / total) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sweep;
    currentAngle = endAngle;
    return {
      ...item,
      percentage,
      startAngle,
      endAngle,
    };
  });
}

function toIsoDateKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatShortDateLabel(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

export function normalizeDailyMatches(
  rows: readonly { date: string; count: number }[],
  days = 30,
  referenceDate: Date = new Date()
): DailyMatchPoint[] {
  const safeDays = Math.max(1, Math.floor(days));
  const countsByDate = new Map<string, number>();

  for (const row of rows) {
    if (!row || typeof row.date !== "string") continue;
    const key = row.date.slice(0, 10);
    const val = typeof row.count === "number" && Number.isFinite(row.count) && row.count > 0
      ? Math.floor(row.count)
      : 0;
    countsByDate.set(key, (countsByDate.get(key) ?? 0) + val);
  }

  const endUtc = new Date(
    Date.UTC(
      referenceDate.getUTCFullYear(),
      referenceDate.getUTCMonth(),
      referenceDate.getUTCDate()
    )
  );

  const result: DailyMatchPoint[] = [];
  for (let offset = safeDays - 1; offset >= 0; offset -= 1) {
    const d = new Date(endUtc);
    d.setUTCDate(endUtc.getUTCDate() - offset);
    const dateKey = toIsoDateKey(d);
    result.push({
      date: dateKey,
      label: formatShortDateLabel(dateKey),
      count: countsByDate.get(dateKey) ?? 0,
    });
  }

  return result;
}
