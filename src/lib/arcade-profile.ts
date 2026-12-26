import type { LatestReplayItem, ReplayAssetRef } from "@/lib/arcade-stats";

export const DEFAULT_PROFILE_BANNER_URL = "/images/profile-banner.webp";

export interface SocialLinks {
  x?: string | null;
  instagram?: string | null;
  youtube?: string | null;
  twitch?: string | null;
  discord?: string | null;
  github?: string | null;
  website?: string | null;
}

export interface PublicHighScoreItem {
  game_id: string;
  game_slug: string;
  game_title: string;
  cover_url?: string | null;
  system: string;
  rom_filename: string;
  ipfs_cid: string;
  size_bytes: number;
  sha256: string;
  crc32: string;
  bios: ReplayAssetRef | null;
  parent: ReplayAssetRef | null;
  score: number;
  achieved_at: string;
  rank: number;
  total_players: number;
  replay_path: string | null;
  replay_url?: string;
  replay_size_bytes: number | null;
  verification_status: string;
}

export interface PublicMatchItem {
  id: string;
  game_id: string;
  game_slug: string | null;
  game_title: string | null;
  system: string | null;
  mode: string;
  duration_seconds: number;
  score: number | null;
  ended_at: string | null;
}

export interface PublicWebProfile {
  username: string;
  avatar_seed: string | null;
  bio: string | null;
  country_code: string | null;
  is_private: boolean;
  social_links: SocialLinks;
  total_plays: number | null;
  total_play_seconds: number | null;
  global_points: number;
  global_rank: number | null;
  first_places: number;
  podiums: number;
  total_1cc: number;
  verified_replays: number;
  netplay_matches: number;
  followers_count: number;
  following_count: number;
  high_scores: PublicHighScoreItem[];
  recent_matches: PublicMatchItem[];
}

export interface ArcadeRank {
  title: string;
  minPoints: number;
  emoji: string;
  iconName:
    | "joystick"
    | "bow-arrow"
    | "fist"
    | "black-belt"
    | "wizard-staff"
    | "guitar"
    | "lightning-trio"
    | "crowned-skull"
    | "flame"
    | "dragon-head"
    | "vortex"
    | "meteor-impact";
  accentClass: string;
}

export const ARCADE_RANKS: ArcadeRank[] = [
  { title: "NOVATO", minPoints: 0, emoji: "🍼", iconName: "joystick", accentClass: "text-muted-gray" },
  { title: "RETADOR", minPoints: 150, emoji: "🏹", iconName: "bow-arrow", accentClass: "text-silver-gray" },
  { title: "LUCHADOR", minPoints: 450, emoji: "✊", iconName: "fist", accentClass: "text-pure-white" },
  { title: "MAESTRO", minPoints: 900, emoji: "🥋", iconName: "black-belt", accentClass: "text-arcade-amber" },
  { title: "GRAN MAESTRO", minPoints: 1500, emoji: "🧙‍♂️", iconName: "wizard-staff", accentClass: "text-arcade-magenta" },
  { title: "LEYENDA", minPoints: 2000, emoji: "🎸", iconName: "guitar", accentClass: "text-arcade-amber" },
  { title: "TITÁN", minPoints: 3500, emoji: "⚡", iconName: "lightning-trio", accentClass: "text-arcade-cyan" },
  { title: "SEÑOR DEL ARCADE", minPoints: 5500, emoji: "👑", iconName: "crowned-skull", accentClass: "text-arcade-amber" },
  { title: "INMORTAL", minPoints: 8500, emoji: "🔥", iconName: "flame", accentClass: "text-arcade-magenta" },
  { title: "MITO VIVIENTE", minPoints: 13000, emoji: "🐉", iconName: "dragon-head", accentClass: "text-arcade-cyan" },
  { title: "DEIDAD 1CC", minPoints: 19000, emoji: "🌌", iconName: "vortex", accentClass: "text-arcade-magenta" },
  { title: "PERRO CALVO SUPREMO", minPoints: 25000, emoji: "☄️", iconName: "meteor-impact", accentClass: "text-arcade-amber" },
];

export const PRESTIGE_START_POINTS = 25000;
export const PRESTIGE_STEP_POINTS = 5000;

export function getArcadePrestigeLevel(points: number): number {
  const safePoints = Math.max(0, Math.floor(Number.isFinite(points) ? points : 0));
  if (safePoints < PRESTIGE_START_POINTS + PRESTIGE_STEP_POINTS) return 0;
  return Math.floor((safePoints - PRESTIGE_START_POINTS) / PRESTIGE_STEP_POINTS);
}

export function getArcadeRank(points: number): ArcadeRank {
  let current = ARCADE_RANKS[0];
  for (const rank of ARCADE_RANKS) {
    if (points >= rank.minPoints) {
      current = rank;
    }
  }
  return current;
}

export interface ArcadeRankProgress {
  current: ArcadeRank;
  next: ArcadeRank | null;
  pointsInTier: number;
  pointsNeeded: number;
  pointsRemaining: number;
  progressPct: number;
  isMaxRank: boolean;
}

export function getArcadeRankProgress(points: number): ArcadeRankProgress {
  const safePoints = Math.max(0, Math.floor(Number.isFinite(points) ? points : 0));
  let currentIndex = 0;
  for (let i = 0; i < ARCADE_RANKS.length; i += 1) {
    if (safePoints >= ARCADE_RANKS[i].minPoints) {
      currentIndex = i;
    }
  }

  const current = ARCADE_RANKS[currentIndex];
  const next = ARCADE_RANKS[currentIndex + 1] ?? null;

  if (!next) {
    return {
      current,
      next: null,
      pointsInTier: safePoints - current.minPoints,
      pointsNeeded: 0,
      pointsRemaining: 0,
      progressPct: 100,
      isMaxRank: true,
    };
  }

  const pointsNeeded = Math.max(1, next.minPoints - current.minPoints);
  const pointsInTier = Math.max(0, safePoints - current.minPoints);
  const pointsRemaining = Math.max(0, next.minPoints - safePoints);
  const progressPct = Math.min(100, Math.max(0, Math.round((pointsInTier / pointsNeeded) * 100)));

  return {
    current,
    next,
    pointsInTier,
    pointsNeeded,
    pointsRemaining,
    progressPct,
    isMaxRank: false,
  };
}

export interface ArcadeBadge {
  id: string;
  title: string;
  subtitle: string;
  tier?: string;
}

export interface ArcadeBadgeExtras {
  streakWeeks?: number;
  gotwMedals?: Array<{ medal_id: string }>;
  bountiesWon?: number;
}

export function computeArcadeBadges(
  profile: PublicWebProfile,
  extras?: ArcadeBadgeExtras
): ArcadeBadge[] {
  const badges: ArcadeBadge[] = [];

  if (profile.first_places > 0) {
    badges.push({
      id: "king",
      title: "REY DEL ARCADE",
      subtitle: `${profile.first_places} × #1`,
    });
  }
  if (profile.podiums > 0) {
    badges.push({
      id: "podium",
      title: "PODIO",
      subtitle: `${profile.podiums} × Top 3`,
    });
  }
  if (profile.total_1cc > 0) {
    badges.push({
      id: "1cc_master",
      title: "1CC MASTER",
      subtitle: `${profile.total_1cc} juegos`,
    });
  }
  if (profile.verified_replays > 0) {
    badges.push({
      id: "verified_replay",
      title: "REPLAY VERIFICADO",
      subtitle: `${profile.verified_replays} auditados`,
    });
  }

  const hours = Math.floor((profile.total_play_seconds ?? 0) / 3600);
  if (hours >= 250) {
    badges.push({ id: "veteran", title: "VETERANO", subtitle: `${hours}h`, tier: "ORO" });
  } else if (hours >= 100) {
    badges.push({ id: "veteran", title: "VETERANO", subtitle: `${hours}h`, tier: "PLATA" });
  } else if (hours >= 25) {
    badges.push({ id: "veteran", title: "VETERANO", subtitle: `${hours}h`, tier: "BRONCE" });
  }

  const netplay = profile.netplay_matches ?? 0;
  if (netplay >= 250) {
    badges.push({ id: "netplay", title: "ANFITRIÓN NETPLAY", subtitle: `${netplay} salas`, tier: "ORO" });
  } else if (netplay >= 100) {
    badges.push({ id: "netplay", title: "ANFITRIÓN NETPLAY", subtitle: `${netplay} salas`, tier: "PLATA" });
  } else if (netplay >= 25) {
    badges.push({ id: "netplay", title: "ANFITRIÓN NETPLAY", subtitle: `${netplay} salas`, tier: "BRONCE" });
  }

  const streakWeeks = extras?.streakWeeks ?? 0;
  if (streakWeeks >= 26) {
    badges.push({ id: "streak", title: "RACHA LEGENDARIA", subtitle: `${streakWeeks} sem`, tier: "ORO" });
  } else if (streakWeeks >= 12) {
    badges.push({ id: "streak", title: "RACHA ACTIVA", subtitle: `${streakWeeks} sem`, tier: "PLATA" });
  } else if (streakWeeks >= 4) {
    badges.push({ id: "streak", title: "RACHA CONSTANTE", subtitle: `${streakWeeks} sem`, tier: "BRONCE" });
  }

  const gotwMedals = extras?.gotwMedals ?? [];
  const goldCount = gotwMedals.filter((m) => m.medal_id === "gotw_gold").length;
  const silverCount = gotwMedals.filter((m) => m.medal_id === "gotw_silver").length;
  const bronzeCount = gotwMedals.filter((m) => m.medal_id === "gotw_bronze").length;
  const partCount = gotwMedals.filter((m) => m.medal_id === "gotw_participant").length;

  if (goldCount > 0) {
    badges.push({ id: "gotw_gold", title: "CAMPEÓN GOTW", subtitle: `${goldCount} × Oro`, tier: "ORO" });
  }
  if (silverCount > 0) {
    badges.push({ id: "gotw_silver", title: "PLATA GOTW", subtitle: `${silverCount} × Plata`, tier: "PLATA" });
  }
  if (bronzeCount > 0) {
    badges.push({ id: "gotw_bronze", title: "BRONCE GOTW", subtitle: `${bronzeCount} × Bronce`, tier: "BRONCE" });
  }
  if (partCount > 0) {
    badges.push({ id: "gotw_participant", title: "PARTICIPANTE GOTW", subtitle: `${partCount} sem` });
  }

  const bountiesWon = extras?.bountiesWon ?? 0;
  if (bountiesWon >= 5) {
    badges.push({ id: "bounty_hunter", title: "CAZARRECOMPENSAS", subtitle: `${bountiesWon} cobrados`, tier: "ORO" });
  } else if (bountiesWon >= 3) {
    badges.push({ id: "bounty_hunter", title: "CAZARRECOMPENSAS", subtitle: `${bountiesWon} cobrados`, tier: "PLATA" });
  } else if (bountiesWon >= 1) {
    badges.push({ id: "bounty_hunter", title: "CAZARRECOMPENSAS", subtitle: `${bountiesWon} cobrados`, tier: "BRONCE" });
  }

  return badges;
}

export function countryCodeToFlagEmoji(code?: string | null): string {
  const clean = code?.trim().toUpperCase();
  if (!clean || clean.length !== 2 || !/^[A-Z]{2}$/.test(clean)) {
    return "";
  }
  const A = 0x1f1e6;
  return String.fromCodePoint(
    A + (clean.charCodeAt(0) - 65),
    A + (clean.charCodeAt(1) - 65)
  );
}

export interface ResolvedSocialLink {
  key: string;
  label: string;
  value: string;
  href: string | null;
}

function buildSocialHref(key: string, raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const handle = trimmed.replace(/^@/, "");
  switch (key) {
    case "x":
      return `https://x.com/${handle}`;
    case "instagram":
      return `https://instagram.com/${handle}`;
    case "youtube":
      return trimmed.startsWith("@")
        ? `https://youtube.com/${trimmed}`
        : `https://youtube.com/@${handle}`;
    case "twitch":
      return `https://twitch.tv/${handle}`;
    case "github":
      return `https://github.com/${handle}`;
    case "website":
      return `https://${trimmed}`;
    case "discord":
    default:
      return null;
  }
}

export function resolveSocialLinks(links?: SocialLinks | null): ResolvedSocialLink[] {
  if (!links) return [];
  const entries: Array<[keyof SocialLinks, string]> = [
    ["x", "X"],
    ["instagram", "IG"],
    ["youtube", "YT"],
    ["twitch", "TWITCH"],
    ["discord", "DISCORD"],
    ["github", "GITHUB"],
    ["website", "WEB"],
  ];

  const resolved: ResolvedSocialLink[] = [];
  for (const [key, label] of entries) {
    const val = links[key]?.trim();
    if (val) {
      resolved.push({
        key,
        label,
        value: val,
        href: buildSocialHref(key, val),
      });
    }
  }
  return resolved;
}

const SOCIAL_LINK_KEYS: Array<keyof SocialLinks> = [
  "x",
  "instagram",
  "youtube",
  "twitch",
  "discord",
  "github",
  "website",
];

/**
 * Normalizes and sanitizes social links before sending them to Supabase.
 * Trims whitespace, omits empty values, and rejects unsafe URI schemes.
 */
export function sanitizeSocialLinks(links?: SocialLinks | null): SocialLinks {
  if (!links) return {};
  const clean: SocialLinks = {};
  for (const key of SOCIAL_LINK_KEYS) {
    const raw = links[key]?.trim();
    if (!raw) continue;
    if (/^(javascript|data|vbscript):/i.test(raw)) continue;
    clean[key] = raw.slice(0, 200);
  }
  return clean;
}

export function toReplayModalItem(
  profile: PublicWebProfile,
  scoreItem: PublicHighScoreItem
): LatestReplayItem | null {
  if (!scoreItem.replay_url || !scoreItem.replay_path) return null;
  return {
    id: `${profile.username}-${scoreItem.game_id}`,
    score: scoreItem.score,
    replay_path: scoreItem.replay_path,
    replay_url: scoreItem.replay_url,
    replay_size_bytes: scoreItem.replay_size_bytes,
    verification_status: scoreItem.verification_status,
    achieved_at: scoreItem.achieved_at,
    username: profile.username,
    global_points: profile.global_points,
    country_code: profile.country_code,
    avatar_seed: profile.avatar_seed,
    game_slug: scoreItem.game_slug,
    game_title: scoreItem.game_title,
    cover_url: scoreItem.cover_url ?? null,
    system: scoreItem.system,
    rom_filename: scoreItem.rom_filename,
    ipfs_cid: scoreItem.ipfs_cid,
    size_bytes: scoreItem.size_bytes,
    sha256: scoreItem.sha256,
    crc32: scoreItem.crc32,
    bios: scoreItem.bios,
    parent: scoreItem.parent,
  };
}

export async function getGameCoverUrlsBySlugs(
  slugs: Array<string | null | undefined>
): Promise<Map<string, string>> {
  const coverMap = new Map<string, string>();
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return coverMap;
  }

  const unique = Array.from(
    new Set(
      slugs
        .filter((s): s is string => Boolean(s && s.trim()))
        .map((s) => s.trim())
    )
  );
  if (unique.length === 0) {
    return coverMap;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const inList = unique.map((s) => encodeURIComponent(s)).join(",");
    const response = await fetch(
      `${supabaseUrl}/rest/v1/games?select=slug,cover_url&slug=in.(${inList})`,
      {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timeout);

    if (!response.ok) {
      return coverMap;
    }

    const rows = (await response.json()) as Array<{
      slug?: string;
      cover_url?: string | null;
    }>;
    if (Array.isArray(rows)) {
      for (const row of rows) {
        const cleanUrl = row.cover_url?.trim();
        if (row.slug && cleanUrl) {
          coverMap.set(row.slug, cleanUrl);
        }
      }
    }
  } catch {
    // Mantener fallback por slug si falla la consulta de portadas
  }

  return coverMap;
}

export async function getPublicWebProfile(
  username: string
): Promise<PublicWebProfile | null> {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey || !username.trim()) {
    return null;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const response = await fetch(
      `${supabaseUrl}/rest/v1/rpc/get_public_web_profile`,
      {
        method: "POST",
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ p_username: username.trim() }),
        signal: controller.signal,
      }
    );

    clearTimeout(timeout);

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as PublicWebProfile | null;
    if (!data || !data.username) {
      return null;
    }

    const baseUrl = supabaseUrl.replace(/\/+$/, "");
    const rawScores = data.high_scores ?? [];
    const coverUrlMap = await getGameCoverUrlsBySlugs(
      rawScores.map((item) => item.game_slug)
    );
    data.high_scores = rawScores.map((item) => ({
      ...item,
      cover_url: coverUrlMap.get(item.game_slug) ?? item.cover_url ?? null,
      replay_url: item.replay_path
        ? `${baseUrl}/storage/v1/object/public/replays/${item.replay_path}`
        : undefined,
    }));

    return data;
  } catch {
    return null;
  }
}

/**
 * Resolves global_points for a list of usernames using the public
 * `get_global_leaderboard` RPC, falling back to `getPublicWebProfile`
 * for any username missing from the leaderboard response.
 */
export async function getGlobalPointsByUsernames(
  usernames: Array<string | null | undefined>
): Promise<Map<string, number>> {
  const unique = Array.from(
    new Set(usernames.filter((u): u is string => Boolean(u && u.trim())).map((u) => u.trim()))
  );
  const pointsMap = new Map<string, number>();
  if (unique.length === 0) return pointsMap;

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return pointsMap;
  }

  const wanted = new Set(unique);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const response = await fetch(
      `${supabaseUrl}/rest/v1/rpc/get_global_leaderboard`,
      {
        method: "POST",
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
          "Content-Type": "application/json",
        },
        body: "{}",
        signal: controller.signal,
      }
    );
    clearTimeout(timeout);

    if (response.ok) {
      const rows = (await response.json()) as Array<{
        username?: string;
        global_points?: number | null;
      }>;
      if (Array.isArray(rows)) {
        for (const row of rows) {
          if (
            row.username &&
            wanted.has(row.username) &&
            typeof row.global_points === "number"
          ) {
            pointsMap.set(row.username, row.global_points);
          }
        }
      }
    }
  } catch {
    // Continúa con fallback por perfil público para los usuarios faltantes
  }

  const missing = unique.filter((u) => !pointsMap.has(u));
  if (missing.length > 0) {
    const profiles = await Promise.all(
      missing.map((u) => getPublicWebProfile(u))
    );
    for (const profile of profiles) {
      if (profile && typeof profile.global_points === "number") {
        pointsMap.set(profile.username, profile.global_points);
      }
    }
  }

  return pointsMap;
}
