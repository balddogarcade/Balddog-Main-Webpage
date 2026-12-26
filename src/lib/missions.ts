/**
 * Deterministic Daily & Weekly Missions engine (zero admin maintenance, no Netplay).
 */

export type MissionCadence = "daily" | "weekly";
export type MissionCategory = "play" | "community" | "viral";

export interface MissionTemplate {
  key: string;
  cadence: MissionCadence;
  category: MissionCategory;
  titleEs: string;
  titleEn: string;
  descriptionEs: string;
  descriptionEn: string;
  rewardAp: number;
  target: number;
}

export const DAILY_MISSION_POOL: MissionTemplate[] = [
  {
    key: "daily_play_3min",
    cadence: "daily",
    category: "play",
    titleEs: "Calentamiento de ficha",
    titleEn: "Warm-up coin",
    descriptionEs: "Juega al menos 3 minutos en cualquier título del catálogo.",
    descriptionEn: "Play at least 3 minutes in any catalog game.",
    rewardAp: 15,
    target: 1,
  },
  {
    key: "daily_roulette_spin",
    cadence: "daily",
    category: "play",
    titleEs: "Gira la ruleta",
    titleEn: "Spin the roulette",
    descriptionEs: "Usa la Ruleta Arcade y prueba el juego que te toque.",
    descriptionEn: "Use Arcade Roulette and try the game you land on.",
    rewardAp: 15,
    target: 1,
  },
  {
    key: "daily_share_link",
    cadence: "daily",
    category: "viral",
    titleEs: "Comparte tu salón",
    titleEn: "Share your arcade",
    descriptionEs: "Comparte tu perfil, un juego o un replay con tu enlace ?ref=.",
    descriptionEn: "Share your profile, a game, or a replay with your ?ref= link.",
    rewardAp: 10,
    target: 1,
  },
  {
    key: "daily_react_replay",
    cadence: "daily",
    category: "community",
    titleEs: "Buen juego (GG)",
    titleEn: "Good Game (GG)",
    descriptionEs: "Deja una reacción rápida en cualquier replay verificado.",
    descriptionEn: "Leave a quick reaction on any verified replay.",
    rewardAp: 10,
    target: 1,
  },
  {
    key: "daily_try_1cc",
    cadence: "daily",
    category: "play",
    titleEs: "Intento 1CC del día",
    titleEn: "Daily 1CC run",
    descriptionEs: "Inicia una partida en modo 1CC con un solo crédito.",
    descriptionEn: "Complete a 1CC attempt using a single credit.",
    rewardAp: 20,
    target: 1,
  },
];

export const WEEKLY_MISSION_POOL: MissionTemplate[] = [
  {
    key: "weekly_gotw_entry",
    cadence: "weekly",
    category: "play",
    titleEs: "Desafío GOTW",
    titleEn: "GOTW Challenge",
    descriptionEs: "Registra un puntaje válido en el Juego de la Semana y vota el próximo.",
    descriptionEn: "Submit a valid score in the Game of the Week and vote for the next one.",
    rewardAp: 40,
    target: 1,
  },
  {
    key: "weekly_viral_visitor",
    cadence: "weekly",
    category: "viral",
    titleEs: "Trae un retador",
    titleEn: "Bring a challenger",
    descriptionEs: "Consigue que al menos 1 visitante único abra tu enlace ?ref=.",
    descriptionEn: "Have at least 1 unique visitor open your ?ref= link.",
    rewardAp: 25,
    target: 1,
  },
  {
    key: "weekly_review_game",
    cadence: "weekly",
    category: "community",
    titleEs: "Crítico del salón",
    titleEn: "Arcade critic",
    descriptionEs: "Publica una reseña multi-categoría en un juego que hayas jugado.",
    descriptionEn: "Publish a multi-category review for a game you have played.",
    rewardAp: 30,
    target: 1,
  },
  {
    key: "weekly_three_games",
    cadence: "weekly",
    category: "play",
    titleEs: "Explorador retro",
    titleEn: "Retro explorer",
    descriptionEs: "Juega 3 títulos distintos durante esta semana ISO.",
    descriptionEn: "Play 3 distinct games during this ISO week.",
    rewardAp: 35,
    target: 3,
  },
];

function deterministicHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickDeterministic(
  pool: MissionTemplate[],
  seed: string,
  count: number
): MissionTemplate[] {
  const scored = pool.map((mission) => ({
    mission,
    weight: deterministicHash(`${seed}:${mission.key}`),
  }));
  scored.sort((a, b) => a.weight - b.weight);
  return scored.slice(0, Math.min(count, pool.length)).map((s) => s.mission);
}

export function getActiveDailyMissions(utcDateKey: string): MissionTemplate[] {
  return pickDeterministic(DAILY_MISSION_POOL, `daily:${utcDateKey}`, 3);
}

export function getActiveWeeklyMissions(isoWeekKey: string): MissionTemplate[] {
  return pickDeterministic(WEEKLY_MISSION_POOL, `weekly:${isoWeekKey}`, 3);
}

export function countClaimableMissions(
  daily: MissionTemplate[],
  weekly: MissionTemplate[],
  utcDateKey: string,
  isoWeekKey: string,
  progressMap: Record<string, number>,
  claimedKeys: Set<string>
): number {
  let count = 0;
  for (const m of daily) {
    const isClaimed = claimedKeys.has(`${m.key}:${utcDateKey}`);
    if (!isClaimed && Number(progressMap[m.key] ?? 0) >= m.target) {
      count += 1;
    }
  }
  for (const m of weekly) {
    const isClaimed = claimedKeys.has(`${m.key}:${isoWeekKey}`);
    if (!isClaimed && Number(progressMap[m.key] ?? 0) >= m.target) {
      count += 1;
    }
  }
  return count;
}
