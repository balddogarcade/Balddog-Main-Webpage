export type HeatmapIntensity = 0 | 1 | 2 | 3 | 4;

export interface ActivityHeatmapCell {
  date: string; // YYYY-MM-DD (UTC)
  count: number;
  level: HeatmapIntensity;
}

export interface ActivityHeatmapData {
  cells: ActivityHeatmapCell[];
  weeks: number;
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  totalEvents: number;
}

const MS_PER_DAY = 86_400_000;

function toUtcDayKey(value: Date | string): string | null {
  const date = typeof value === "string" ? new Date(value) : value;
  const ms = date.getTime();
  if (Number.isNaN(ms)) return null;
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getIntensityLevel(count: number): HeatmapIntensity {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count <= 4) return 3;
  return 4;
}

function dayKeyToUtcDayNumber(dayKey: string): number {
  const [y, m, d] = dayKey.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

export function buildActivityHeatmapData({
  timestamps,
  weeks = 12,
  now = new Date(),
}: {
  timestamps: Array<string | null | undefined>;
  weeks?: number;
  now?: Date;
}): ActivityHeatmapData {
  const safeWeeks = Math.max(1, Math.min(52, Math.floor(weeks)));
  const totalDays = safeWeeks * 7;

  const counts = new Map<string, number>();
  let totalEvents = 0;

  for (const raw of timestamps) {
    if (!raw) continue;
    const key = toUtcDayKey(raw);
    if (!key) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    totalEvents += 1;
  }

  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  const todayDayNumber = Math.floor(todayUtc / MS_PER_DAY);

  const cells: ActivityHeatmapCell[] = [];
  let activeDays = 0;

  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const date = new Date(todayUtc - offset * MS_PER_DAY);
    const key = toUtcDayKey(date)!;
    const count = counts.get(key) ?? 0;
    if (count > 0) activeDays += 1;
    cells.push({
      date: key,
      count,
      level: getIntensityLevel(count),
    });
  }

  // Compute streaks across all recorded active days (not only the visible window)
  const activeDayNumbers = Array.from(counts.keys())
    .map(dayKeyToUtcDayNumber)
    .sort((a, b) => a - b);

  let longestStreak = 0;
  let running = 0;
  let prevDay: number | null = null;

  for (const dayNum of activeDayNumbers) {
    if (prevDay !== null && dayNum === prevDay + 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevDay = dayNum;
  }

  // Current streak counts back from today, or yesterday if nothing logged today yet
  const activeSet = new Set(activeDayNumbers);
  let currentStreak = 0;
  let cursor = activeSet.has(todayDayNumber)
    ? todayDayNumber
    : activeSet.has(todayDayNumber - 1)
      ? todayDayNumber - 1
      : null;

  while (cursor !== null && activeSet.has(cursor)) {
    currentStreak += 1;
    cursor -= 1;
  }

  return {
    cells,
    weeks: safeWeeks,
    currentStreak,
    longestStreak,
    activeDays,
    totalEvents,
  };
}
