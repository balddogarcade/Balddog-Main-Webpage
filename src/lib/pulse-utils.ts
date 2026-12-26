/**
 * Shared types and parser for the `get_arcade_pulse` RPC payload.
 * Used identically by HomeLiveSections and PulseLiveView.
 */

export interface PulseRecent1ccItem {
  id: string;
  title: string;
  username: string;
  clanTag?: string | null;
  score: string;
  href: string;
  urlIcon?: string | null;
  coverUrl?: string | null;
}

export interface PulseHotBountyItem {
  id: string;
  title: string;
  potAp: number;
  href: string;
  urlIcon?: string | null;
  coverUrl?: string | null;
}

export interface PulseMedalItem {
  id: string;
  label: string;
  username: string;
  kind?: "gotw" | "bounty" | "1cc";
  eventAt?: string | null;
}

export interface PulseRecentRankItem {
  userId: string;
  username: string;
  avatarSeed?: string | null;
  clanTag?: string | null;
  globalPoints: number;
  achievedAt?: string | null;
}

export interface PulseRecentPlayItem {
  id: string;
  title: string;
  slug: string;
  username: string;
  durationLabel: string;
  urlIcon?: string | null;
  coverUrl?: string | null;
}

export interface PulseDownloadItem {
  slug: string;
  title: string;
  system: string;
  downloadCount: number;
  lastDownloadedAt?: string | null;
  urlIcon?: string | null;
  coverUrl?: string | null;
}

export interface PulseNewGameItem {
  slug: string;
  title: string;
  system: string;
  urlIcon?: string | null;
  coverUrl?: string | null;
}

export interface PulseNewPlayerItem {
  username: string;
  tag?: string;
  avatarSeed?: string | null;
}

export interface ArcadePulsePayload {
  recent1cc: PulseRecent1ccItem[];
  hotBounties: PulseHotBountyItem[];
  recentMedals: PulseMedalItem[];
  recentRanks: PulseRecentRankItem[];
  recentPlays: PulseRecentPlayItem[];
  recentDownloads: PulseDownloadItem[];
  newGames: PulseNewGameItem[];
  newPlayers: PulseNewPlayerItem[];
}

export function formatShortDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  if (safe < 60) return `${safe}s`;
  const mins = Math.floor(safe / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export function parseArcadePulsePayload(
  raw: unknown,
  locale: "es" | "en",
  buildGameHref: (slug: string) => string,
  fallbackBountiesHref: string,
  fallbackRankingsHref: string
): ArcadePulsePayload {
  const empty: ArcadePulsePayload = {
    recent1cc: [],
    hotBounties: [],
    recentMedals: [],
    recentRanks: [],
    recentPlays: [],
    recentDownloads: [],
    newGames: [],
    newPlayers: [],
  };
  if (!raw || typeof raw !== "object") return empty;

  const numLocale = locale === "en" ? "en-US" : "es-ES";
  const pulse = raw as Record<string, unknown>;
  const arr = (k: string): Array<Record<string, unknown>> =>
    Array.isArray(pulse[k]) ? (pulse[k] as Array<Record<string, unknown>>) : [];

  return {
    recent1cc: arr("recent_1cc").map((r, i) => ({
      id: String(r.id ?? i),
      title: String(r.title ?? "Arcade"),
      username: String(r.username ?? "player"),
      clanTag: r.clan_tag ? String(r.clan_tag).toUpperCase() : null,
      score: Number(r.score ?? 0).toLocaleString(numLocale),
      href: r.slug ? buildGameHref(String(r.slug)) : fallbackRankingsHref,
      urlIcon: r.url_icon ? String(r.url_icon) : null,
      coverUrl: r.cover_url ? String(r.cover_url) : null,
    })),
    hotBounties: arr("hot_bounties").map((b, i) => ({
      id: String(b.id ?? i),
      title: String(b.title ?? "Arcade"),
      potAp: Number(b.pot_ap ?? 0),
      href: b.slug ? buildGameHref(String(b.slug)) : fallbackBountiesHref,
      urlIcon: b.url_icon ? String(b.url_icon) : null,
      coverUrl: b.cover_url ? String(b.cover_url) : null,
    })),
    recentMedals: arr("recent_medals").map((m, i) => ({
      id: String(m.id ?? i),
      label: String(m.label ?? "Medal"),
      username: String(m.username ?? "player"),
      kind:
        m.kind === "gotw" || m.kind === "bounty" || m.kind === "1cc"
          ? m.kind
          : undefined,
      eventAt: m.event_at ? String(m.event_at) : null,
    })),
    recentRanks: arr("recent_ranks")
      .filter((r) => Boolean(r.username))
      .map((r, i) => ({
        userId: String(r.user_id ?? i),
        username: String(r.username),
        avatarSeed: r.avatar_seed ? String(r.avatar_seed) : null,
        clanTag: r.clan_tag ? String(r.clan_tag).toUpperCase() : null,
        globalPoints: Number(r.global_points ?? 0),
        achievedAt: r.achieved_at ? String(r.achieved_at) : null,
      })),
    recentPlays: arr("recent_plays").map((p, i) => ({
      id: String(p.id ?? i),
      title: String(p.title ?? "Arcade"),
      slug: String(p.slug ?? ""),
      username: String(p.username ?? "player"),
      durationLabel: formatShortDuration(Number(p.duration_seconds ?? 0)),
      urlIcon: p.url_icon ? String(p.url_icon) : null,
      coverUrl: p.cover_url ? String(p.cover_url) : null,
    })),
    recentDownloads: arr("recent_downloads").map((d) => ({
      slug: String(d.slug ?? ""),
      title: String(d.title ?? "Arcade"),
      system: String(d.system ?? "ARCADE"),
      downloadCount: Number(d.download_count ?? 0),
      lastDownloadedAt: d.last_downloaded_at ? String(d.last_downloaded_at) : null,
      urlIcon: d.url_icon ? String(d.url_icon) : null,
      coverUrl: d.cover_url ? String(d.cover_url) : null,
    })),
    newGames: arr("new_games").map((g) => ({
      slug: String(g.slug ?? ""),
      title: String(g.title ?? "Arcade"),
      system: String(g.system ?? "ARCADE"),
      urlIcon: g.url_icon ? String(g.url_icon) : null,
      coverUrl: g.cover_url ? String(g.cover_url) : null,
    })),
    newPlayers: arr("new_players")
      .filter((p) => Boolean(p.username))
      .map((p) => ({
        username: String(p.username),
        tag: p.tag ? String(p.tag).toUpperCase() : undefined,
        avatarSeed: p.avatar_seed ? String(p.avatar_seed) : null,
      })),
  };
}
