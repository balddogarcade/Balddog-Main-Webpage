"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  AtSign,
  Award,
  BarChart3,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  ExternalLink,
  Flame,
  Gamepad2,
  Globe,
  Hash,
  Loader2,
  Lock,
  Medal,
  MessageSquare,
  Play,
  PlaySquare,
  Share2,
  ShieldCheck,
  Sparkles,
  Trophy,
  Tv,
  UserCheck,
  UserMinus,
  Users,
  Wifi,
} from "lucide-react";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { CountryFlag } from "@/components/country-flag";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { ArcadeRankIcon } from "@/components/ui/arcade-rank-icon";
import { ArcadeBadgeMedal } from "@/components/ui/arcade-badge-medal";
import { FollowButton } from "@/components/social/follow-button";
import { useAuth } from "@/components/auth/auth-context";
import { GameImage } from "@/components/games/game-image";
import { trackNavigation, trackSocialAction } from "@/lib/analytics";
import { recordNonFatal } from "@/lib/diagnostics";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupporterUsernames } from "@/lib/supporters";
import {
  DEFAULT_PROFILE_BANNER_URL,
  type ArcadeBadge,
  type PublicHighScoreItem,
  type PublicMatchItem,
  type ResolvedSocialLink,
  getArcadeRank,
} from "@/lib/arcade-profile";
import { formatPlayDuration } from "@/lib/arcade-stats";
import { formatRelativeDate } from "@/lib/profile-data";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";
import { resolveBannerVisual } from "@/lib/cosmetics-styles";
import { cn } from "@/lib/utils";

const FALLBACK_GRID_STYLE: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)",
  backgroundSize: "24px 24px",
};

function getSystemAccentText(system?: string | null): string {
  const s = (system || "").toUpperCase();
  if (s.includes("NEOGEO")) return "text-arcade-amber";
  if (s.includes("CPS")) return "text-arcade-magenta";
  if (s.includes("PGM")) return "text-pure-white";
  return "text-silver-gray";
}

function getRankCellAccent(rank: number): string {
  if (rank === 1) return "text-arcade-amber";
  if (rank === 2) return "text-pure-white";
  if (rank === 3) return "text-silver-gray";
  return "text-muted-gray";
}

function getSocialPlatformIcon(key: string): React.ReactNode {
  switch (key) {
    case "x":
      return <AtSign className="h-3.5 w-3.5 text-muted-gray shrink-0" aria-hidden="true" />;
    case "instagram":
      return <Camera className="h-3.5 w-3.5 text-muted-gray shrink-0" aria-hidden="true" />;
    case "youtube":
      return <PlaySquare className="h-3.5 w-3.5 text-muted-gray shrink-0" aria-hidden="true" />;
    case "twitch":
      return <Tv className="h-3.5 w-3.5 text-muted-gray shrink-0" aria-hidden="true" />;
    case "discord":
      return <MessageSquare className="h-3.5 w-3.5 text-muted-gray shrink-0" aria-hidden="true" />;
    case "github":
      return <Code2 className="h-3.5 w-3.5 text-muted-gray shrink-0" aria-hidden="true" />;
    case "website":
    default:
      return <Globe className="h-3.5 w-3.5 text-muted-gray shrink-0" aria-hidden="true" />;
  }
}

/* -------------------------------------------------------------------------- */
/* SectionHeader                                                              */
/* -------------------------------------------------------------------------- */

export function ProfileSectionHeader({
  title,
  count,
  icon,
  right,
  className,
}: {
  title: string;
  count?: number;
  icon?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 bg-pure-black border-b border-charcoal min-h-[40px] rounded-none",
        className
      )}
    >
      <div className="flex items-center gap-2 px-3.5 py-2 min-w-0">
        {icon && <span className="text-muted-gray shrink-0">{icon}</span>}
        <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-pure-white truncate">
          {title}
        </h2>
        {typeof count === "number" && (
          <span className="font-mono text-[10px] text-muted-gray tabular-nums">
            ({count})
          </span>
        )}
      </div>
      {right && <div className="flex items-stretch shrink-0">{right}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. ProfileCoverBanner (portada WebP compartida)                            */
/* -------------------------------------------------------------------------- */

export function ProfileCoverBanner({
  username,
  bannerUrl = DEFAULT_PROFILE_BANNER_URL,
  bannerCosmeticId,
  copied = false,
  onShareProfile,
}: {
  username: string;
  bannerUrl?: string | null;
  bannerCosmeticId?: string | null;
  copied?: boolean;
  onShareProfile?: () => void;
}) {
  const { t } = useTranslation();
  const [failed, setFailed] = React.useState(false);
  const bannerVisual = resolveBannerVisual(bannerCosmeticId);

  return (
    <div
      className={cn(
        "relative h-24 sm:h-28 lg:h-32 w-full bg-pure-black border-b border-charcoal overflow-hidden select-none rounded-none",
        bannerVisual?.accentBorderClass
      )}
    >
      {!failed && bannerUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={bannerUrl}
            alt={`Portada de ${username}`}
            onError={() => setFailed(true)}
            className="h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-obsidian/80 to-transparent"
          />
        </>
      ) : (
        <div className="h-full w-full bg-obsidian" style={FALLBACK_GRID_STYLE} />
      )}

      {bannerVisual && (
        <div
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0 z-10", bannerVisual.overlayClass)}
          style={{
            backgroundImage: bannerVisual.backgroundImage,
            backgroundSize: bannerCosmeticId === "banner-neogeo-grid" ? "24px 24px" : undefined,
          }}
        />
      )}

      {onShareProfile && (
        <button
          type="button"
          onClick={onShareProfile}
          aria-label={t.profile.publicView.shareProfile}
          className="absolute top-0 right-0 z-20 inline-flex items-center gap-1.5 border-l border-b border-charcoal bg-pure-black/90 hover:bg-graphite px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-arcade-amber" aria-hidden="true" />
              <span>{t.profile.publicView.copied}</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.profile.publicView.shareProfile}</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. ProfileIdentityHeader                                                   */
/* -------------------------------------------------------------------------- */

export function ProfileIdentityHeader({
  username,
  avatarSeed,
  countryCode,
  bio,
  globalPoints,
  globalRank,
  clanTag,
  avatarFrameClass,
  profileTitle,
  isSupporter,
  isPrivate,
  onFollowChange,
}: {
  username: string;
  avatarSeed?: string | null;
  countryCode?: string | null;
  bio?: string | null;
  globalPoints: number;
  globalRank: number | null;
  clanTag?: string | null;
  avatarFrameClass?: string;
  profileTitle?: string | null;
  isSupporter?: boolean;
  isPrivate?: boolean;
  onFollowChange: (isNowFollowing: boolean) => void;
}) {
  const { locale, t } = useTranslation();
  const rank = getArcadeRank(globalPoints);
  const numberLocale = locale === "en" ? "en-US" : "es-ES";

  return (
    <div className="flex flex-col md:flex-row md:items-stretch bg-carbon border-b border-charcoal rounded-none">
      {/* Avatar sobresaliente grande flush izquierda */}
      <div className="flex items-end md:items-stretch shrink-0 border-b md:border-b-0 md:border-r border-charcoal">
        <div
          className={cn(
            "relative z-20 -mt-12 sm:-mt-16 md:-mt-20 ml-4 md:ml-0 border-t-2 border-r md:border-r-0 border-carbon bg-pure-black w-28 sm:w-36 md:w-40 lg:w-44 shrink-0 shadow-[0_-8px_24px_rgba(0,0,0,0.75)] overflow-hidden",
            avatarFrameClass || "ring-1 ring-inset ring-pure-white/20"
          )}
        >
          <DiceBearAvatar
            seed={avatarSeed}
            fallbackSeed={username}
            size={160}
            alt={`Avatar de ${username}`}
            className="!w-full !h-full aspect-square !border-0 !p-2 !bg-pure-black"
          />
        </div>

        {/* Identidad móvil */}
        <div className="md:hidden flex-1 min-w-0 px-3 py-2.5 flex flex-col justify-center">
          <div className="flex items-center gap-2 min-w-0">
            <CountryFlag code={countryCode} className="h-3.5 w-5 shrink-0 border border-charcoal" />
            <h1 className="font-display text-lg font-bold text-pure-white truncate">
              <UsernameWithBadge
                username={username}
                clanTag={clanTag}
                isSupporter={isSupporter}
                globalPoints={globalPoints}
              />
            </h1>
            {isPrivate && (
              <Lock className="h-3.5 w-3.5 text-muted-gray shrink-0" aria-label="Perfil privado" />
            )}
          </div>
          {profileTitle && (
            <div
              className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-wider truncate"
              style={{ color: "var(--profile-accent, #FF8A00)" }}
            >
              {profileTitle}
            </div>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-gray tabular-nums">
            <span className="inline-flex items-center gap-1 text-pure-white font-bold">
              <ArcadeRankIcon rank={rank} size={13} />
              {rank.title}
            </span>
            <span>·</span>
            <span>{globalPoints.toLocaleString(numberLocale)} PTS</span>
            {globalRank !== null && (
              <>
                <span>·</span>
                <span className="text-arcade-amber font-bold">#{globalRank}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Centro: bloque superior (nombre + rango/PTS/rank + Follow) y debajo bio a ancho completo */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="hidden md:flex items-stretch border-b border-charcoal bg-pure-black">
          <div className="flex-1 min-w-0 px-4 py-3 flex flex-col justify-center">
            <div className="flex items-center gap-2.5 min-w-0">
              <CountryFlag code={countryCode} className="h-4 w-6 shrink-0 border border-charcoal" />
              <h1 className="font-display text-xl lg:text-2xl font-bold text-pure-white truncate tracking-tight">
                <UsernameWithBadge
                  username={username}
                  clanTag={clanTag}
                  isSupporter={isSupporter}
                  globalPoints={globalPoints}
                />
              </h1>
              {isPrivate && (
                <Lock className="h-4 w-4 text-muted-gray shrink-0" aria-label="Perfil privado" />
              )}
            </div>
            {profileTitle && (
              <div
                className="mt-0.5 font-mono text-[11px] font-bold uppercase tracking-wider truncate"
                style={{ color: "var(--profile-accent, #FF8A00)" }}
              >
                {profileTitle}
              </div>
            )}
          </div>

          <div className="shrink-0 flex items-stretch divide-x divide-charcoal border-l border-charcoal font-mono text-[11px] uppercase tracking-wider tabular-nums">
            <span className="px-3.5 inline-flex items-center gap-1.5 bg-obsidian text-pure-white font-bold whitespace-nowrap">
              <ArcadeRankIcon rank={rank} size={15} />
              {rank.title}
            </span>
            <span className="px-3.5 inline-flex items-center gap-1.5 bg-carbon text-silver-gray font-bold whitespace-nowrap">
              <Sparkles className="h-3.5 w-3.5 text-arcade-magenta" aria-hidden="true" />
              {globalPoints.toLocaleString(numberLocale)} PTS
            </span>
            {globalRank !== null && (
              <span className="px-3.5 inline-flex items-center gap-1 bg-obsidian text-arcade-amber font-bold whitespace-nowrap">
                <Hash className="h-3.5 w-3.5" aria-hidden="true" />
                {globalRank}
              </span>
            )}
            <div className="flex items-stretch bg-obsidian empty:hidden [&>div]:h-full [&_button]:h-full [&_button]:px-5 [&_button]:border-0 [&_button]:justify-center">
              <FollowButton
                targetUsername={username}
                source="public_profile"
                onFollowChange={onFollowChange}
              />
            </div>
          </div>
        </div>

        {/* Bio a ancho completo */}
        <div className="px-4 py-3 flex-1 flex items-center bg-carbon">
          {bio ? (
            <p className="text-xs sm:text-sm text-silver-gray leading-relaxed max-w-4xl">
              {bio}
            </p>
          ) : (
            <p className="font-mono text-[11px] text-muted-gray">
              {t.profile.publicView.noBio}
            </p>
          )}
        </div>

        {/* Follow móvil flush debajo de bio */}
        <div className="md:hidden border-t border-charcoal empty:hidden [&>div]:w-full [&_button]:w-full [&_button]:min-h-[42px] [&_button]:justify-center [&_button]:border-0">
          <FollowButton
            targetUsername={username}
            source="public_profile"
            onFollowChange={onFollowChange}
          />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. ProfileStatsPanel (2x4 flush con iconos)                                */
/* -------------------------------------------------------------------------- */

export function ProfileStatsPanel({
  followersCount,
  followingCount,
  totalPlaySeconds,
  totalPlays,
  total1cc,
  podiums,
  verifiedReplays,
  netplayMatches,
  isPrivate,
}: {
  followersCount: number;
  followingCount: number;
  totalPlaySeconds?: number | null;
  totalPlays?: number | null;
  total1cc: number;
  podiums: number;
  verifiedReplays: number;
  netplayMatches: number;
  isPrivate?: boolean;
}) {
  const { locale, t } = useTranslation();
  const numberLocale = locale === "en" ? "en-US" : "es-ES";

  const cells: Array<{
    key: string;
    label: string;
    value: string;
    accent: string;
    icon: React.ReactNode;
  }> = [
    {
      key: "followers",
      label: t.profile.publicView.followersStat,
      value: followersCount.toLocaleString(numberLocale),
      accent: "text-pure-white",
      icon: <Users className="h-5 w-5 sm:h-6 sm:w-6 text-muted-gray shrink-0" aria-hidden="true" />,
    },
    {
      key: "following",
      label: t.profile.publicView.followingStat,
      value: followingCount.toLocaleString(numberLocale),
      accent: "text-pure-white",
      icon: <UserCheck className="h-5 w-5 sm:h-6 sm:w-6 text-muted-gray shrink-0" aria-hidden="true" />,
    },
  ];

  if (!isPrivate) {
    cells.push(
      {
        key: "time",
        label: t.profile.publicView.timeStat,
        value: formatPlayDuration(totalPlaySeconds ?? 0),
        accent: "text-pure-white",
        icon: <Clock className="h-5 w-5 sm:h-6 sm:w-6 text-muted-gray shrink-0" aria-hidden="true" />,
      },
      {
        key: "plays",
        label: t.profile.publicView.playsStat,
        value: (totalPlays ?? 0).toLocaleString(numberLocale),
        accent: "text-pure-white",
        icon: <Gamepad2 className="h-5 w-5 sm:h-6 sm:w-6 text-muted-gray shrink-0" aria-hidden="true" />,
      },
      {
        key: "1cc",
        label: "1CC",
        value: total1cc.toLocaleString(numberLocale),
        accent: "text-arcade-amber",
        icon: <Flame className="h-5 w-5 sm:h-6 sm:w-6 text-arcade-amber shrink-0" aria-hidden="true" />,
      },
      {
        key: "podiums",
        label: t.profile.publicView.podiumsStat,
        value: podiums.toLocaleString(numberLocale),
        accent: "text-pure-white",
        icon: <Medal className="h-5 w-5 sm:h-6 sm:w-6 text-silver-gray shrink-0" aria-hidden="true" />,
      },
      {
        key: "verified",
        label: t.profile.publicView.verifiedStat,
        value: verifiedReplays.toLocaleString(numberLocale),
        accent: "text-arcade-magenta",
        icon: <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6 text-arcade-magenta shrink-0" aria-hidden="true" />,
      },
      {
        key: "netplay",
        label: "NETPLAY",
        value: netplayMatches.toLocaleString(numberLocale),
        accent: "text-silver-gray",
        icon: <Wifi className="h-5 w-5 sm:h-6 sm:w-6 text-silver-gray shrink-0" aria-hidden="true" />,
      }
    );
  }

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <ProfileSectionHeader
        title={t.profile.publicView.statsTitle}
        icon={<BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />}
      />
      <div className="grid grid-cols-2 divide-x divide-y divide-charcoal bg-obsidian/70 font-mono tabular-nums">
        {cells.map((cell) => (
          <div key={cell.key} className="px-3 py-4 flex flex-col items-center text-center gap-1">
            <div className={cn("inline-flex items-center gap-2 text-xl sm:text-2xl font-bold leading-tight", cell.accent)}>
              {cell.icon}
              <span>{cell.value}</span>
            </div>
            <div className="text-[10px] tracking-[0.14em] text-muted-gray">
              {cell.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. ProfileSocialLinksPanel                                                 */
/* -------------------------------------------------------------------------- */

export function ProfileSocialLinksPanel({
  links,
}: {
  links: ResolvedSocialLink[];
}) {
  const { t } = useTranslation();
  if (links.length === 0) return null;

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <ProfileSectionHeader
        title={t.profile.publicView.linksTitle}
        icon={<Globe className="h-3.5 w-3.5" aria-hidden="true" />}
      />
      <div className="grid grid-cols-2 divide-x divide-y divide-charcoal font-mono text-[10px]">
        {links.map((link) => {
          const inner = (
            <>
              {getSocialPlatformIcon(link.key)}
              <span className="truncate text-pure-white">{link.value}</span>
              {link.href && (
                <ExternalLink
                  className="h-3 w-3 shrink-0 text-muted-gray group-hover:text-arcade-magenta transition-colors ml-auto"
                  aria-hidden="true"
                />
              )}
            </>
          );

          if (link.href) {
            return (
              <a
                key={link.key}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                title={link.label}
                className="group flex items-center gap-1.5 px-3 py-2.5 bg-obsidian/60 hover:bg-graphite transition-colors min-w-0"
              >
                {inner}
              </a>
            );
          }

          return (
            <div
              key={link.key}
              title={`${link.label}: ${link.value}`}
              className="flex items-center gap-1.5 px-3 py-2.5 bg-obsidian/60 min-w-0"
            >
              {inner}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. ProfileBadgesPanel (medallas reutilizables Iconify)                     */
/* -------------------------------------------------------------------------- */

export function ProfileBadgesPanel({ badges }: { badges: ArcadeBadge[] }) {
  const { t } = useTranslation();

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <ProfileSectionHeader
        title={t.profile.publicView.badgesTitle}
        count={badges.length}
        icon={<Award className="h-3.5 w-3.5" aria-hidden="true" />}
      />
      {badges.length === 0 ? (
        <div className="px-4 py-4 bg-obsidian/50 font-mono text-[11px] text-muted-gray">
          {t.profile.publicView.noBadgesYet}
        </div>
      ) : (
        <div className="grid grid-cols-2 divide-x divide-y divide-charcoal bg-carbon">
          {badges.map((badge) => (
            <div key={badge.id} className="px-3 py-4 bg-obsidian/60 flex items-center justify-center">
              <ArcadeBadgeMedal badge={badge} size="lg" orientation="vertical" />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. ProfileSocialNetworkPanel (datos reales vía get_follow_list)            */
/* -------------------------------------------------------------------------- */

interface SocialUserRow {
  user_id: string;
  username: string;
  avatar_seed: string | null;
  country_code: string | null;
  isSupporter?: boolean;
}

export function ProfileSocialNetworkPanel({
  targetUsername,
  followersCount,
  followingCount,
}: {
  targetUsername: string;
  followersCount: number;
  followingCount: number;
}) {
  const { locale, t } = useTranslation();
  const { user } = useAuth();
  const [kind, setKind] = React.useState<"followers" | "following">("followers");
  const [rows, setRows] = React.useState<SocialUserRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [resolvedId, setResolvedId] = React.useState<string | null>(null);
  const [myFollowingIds, setMyFollowingIds] = React.useState<Set<string>>(() => new Set());
  const [unfollowingId, setUnfollowingId] = React.useState<string | null>(null);
  const [followingDelta, setFollowingDelta] = React.useState(0);

  const isOwnProfile = Boolean(user && resolvedId && user.id === resolvedId);
  const displayedFollowingCount = Math.max(0, followingCount + followingDelta);

  const handleConfirmUnfollow = async (target: SocialUserRow) => {
    const confirmMsg = t.social.unfollowConfirmTemplate.replace(
      "{username}",
      target.username
    );
    if (typeof window !== "undefined" && !window.confirm(confirmMsg)) {
      return;
    }

    setUnfollowingId(target.user_id);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.rpc("unfollow_user", {
        p_target_user_id: target.user_id,
      });
      if (error) throw error;
      trackSocialAction("unfollow", "public_profile_social");
      setMyFollowingIds((prev) => {
        const updated = new Set(prev);
        updated.delete(target.user_id);
        return updated;
      });
      if (kind === "following") {
        setRows((prev) => prev.filter((row) => row.user_id !== target.user_id));
      }
      if (isOwnProfile) {
        setFollowingDelta((d) => d - 1);
      }
    } catch (err) {
      recordNonFatal(err, { area: "social", action: "unfollow_from_panel" });
    } finally {
      setUnfollowingId(null);
    }
  };

  React.useEffect(() => {
    if (!user?.id) return;
    let active = true;
    const supabase = getSupabaseBrowserClient();
    void supabase
      .rpc("get_follow_list", { p_user_id: user.id, p_kind: "following" })
      .then(({ data }) => {
        if (!active || !Array.isArray(data)) return;
        const ids = new Set<string>();
        for (const row of data as Array<{ user_id?: string }>) {
          if (row.user_id) ids.add(row.user_id);
        }
        setMyFollowingIds(ids);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  React.useEffect(() => {
    let active = true;

    async function resolveProfileId() {
      const supabase = getSupabaseBrowserClient();
      try {
        const { data } = await supabase
          .from("profiles")
          .select("id")
          .eq("username", targetUsername)
          .maybeSingle();

        const directId = (data as { id?: string } | null)?.id ?? null;
        if (directId) {
          if (active) setResolvedId(directId);
          return;
        }

        const { data: leaderboardRows } = await supabase.rpc("get_global_leaderboard");
        if (Array.isArray(leaderboardRows)) {
          const match = (
            leaderboardRows as Array<{ user_id?: string; username?: string }>
          ).find((row) => row.username === targetUsername);
          if (match?.user_id) {
            if (active) setResolvedId(match.user_id);
            return;
          }
        }

        if (active) {
          setResolvedId(null);
          setLoading(false);
        }
      } catch (err) {
        recordNonFatal(err, { area: "public_profile", action: "resolve_social_user_id" });
        if (active) {
          setResolvedId(null);
          setLoading(false);
        }
      }
    }

    void resolveProfileId();
    return () => {
      active = false;
    };
  }, [targetUsername]);

  React.useEffect(() => {
    if (!resolvedId) return;
    let active = true;

    async function loadFollowList() {
      const supabase = getSupabaseBrowserClient();
      try {
        const { data, error } = await supabase.rpc("get_follow_list", {
          p_user_id: resolvedId,
          p_kind: kind,
        });
        if (!active) return;
        if (error) {
          recordNonFatal(error, { area: "public_profile", action: "get_follow_list" });
          setRows([]);
          return;
        }
        const list = Array.isArray(data) ? (data as SocialUserRow[]).slice(0, 6) : [];
        let supporters = new Set<string>();
        try {
          supporters = await getSupporterUsernames(list.map((u) => u.username));
        } catch {
          // Mostrar lista igual aunque falle la consulta de supporters
        }
        if (!active) return;
        setRows(
          list.map((u) => ({
            ...u,
            isSupporter: supporters.has(u.username),
          }))
        );
      } catch (err) {
        recordNonFatal(err, { area: "public_profile", action: "load_follow_list" });
        if (active) setRows([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadFollowList();
    return () => {
      active = false;
    };
  }, [resolvedId, kind]);

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <ProfileSectionHeader
        title={t.profile.publicView.socialTitle}
        icon={<Users className="h-3.5 w-3.5" aria-hidden="true" />}
        right={
          <div className="flex items-stretch divide-x divide-charcoal border-l border-charcoal font-mono text-[10px] font-bold uppercase">
            <button
              type="button"
              onClick={() => {
                if (kind !== "followers") {
                  setLoading(true);
                  setKind("followers");
                }
              }}
              className={cn(
                "px-2.5 py-2 cursor-pointer transition-colors whitespace-nowrap",
                kind === "followers"
                  ? "bg-carbon text-pure-white shadow-[inset_0_-2px_0_#FF2A85]"
                  : "bg-pure-black text-muted-gray hover:text-pure-white"
              )}
            >
              {t.profile.publicView.followersLabel} ({followersCount})
            </button>
            <button
              type="button"
              onClick={() => {
                if (kind !== "following") {
                  setLoading(true);
                  setKind("following");
                }
              }}
              className={cn(
                "px-2.5 py-2 cursor-pointer transition-colors whitespace-nowrap",
                kind === "following"
                  ? "bg-carbon text-pure-white shadow-[inset_0_-2px_0_#FF2A85]"
                  : "bg-pure-black text-muted-gray hover:text-pure-white"
              )}
            >
              {t.profile.publicView.followingLabel} ({displayedFollowingCount})
            </button>
          </div>
        }
      />

      {loading ? (
        <div className="p-4 font-mono text-[11px] text-muted-gray bg-obsidian/50">
          {t.common.loading}
        </div>
      ) : rows.length === 0 ? (
        <div className="p-4 font-mono text-[11px] text-muted-gray bg-obsidian/50">
          {t.profile.publicView.socialEmpty}
        </div>
      ) : (
        <div className="divide-y divide-charcoal">
          {rows.map((u) => {
            const href = localizePath(`/u/${encodeURIComponent(u.username)}`, locale);
            const alreadyFollowing = myFollowingIds.has(u.user_id);
            const isSelf = user?.id === u.user_id;
            const hideButton = isSelf || (kind === "followers" && alreadyFollowing);

            return (
              <div
                key={u.user_id}
                className={cn(
                  "grid items-stretch divide-x divide-charcoal bg-carbon hover:bg-graphite/50 transition-colors",
                  hideButton ? "grid-cols-[44px_1fr]" : "grid-cols-[44px_1fr_auto]"
                )}
              >
                <Link
                  href={href}
                  onClick={() =>
                    trackNavigation(href, "public_profile_social", u.username)
                  }
                  className="bg-pure-black p-1 flex items-center justify-center"
                >
                  <DiceBearAvatar
                    seed={u.avatar_seed}
                    fallbackSeed={u.username}
                    size={32}
                    alt={u.username}
                    className="!w-8 !h-8 !p-0 !border-0"
                  />
                </Link>

                <Link
                  href={href}
                  onClick={() =>
                    trackNavigation(href, "public_profile_social", u.username)
                  }
                  className="px-2.5 py-2 flex items-center gap-1.5 min-w-0"
                >
                  <CountryFlag
                    code={u.country_code}
                    className="h-3 w-4 shrink-0 border border-charcoal"
                  />
                  <span className="font-display text-xs font-bold text-pure-white truncate hover:text-arcade-magenta transition-colors">
                    <UsernameWithBadge
                      username={u.username}
                      isSupporter={u.isSupporter}
                    />
                  </span>
                </Link>

                {!hideButton && (
                  <div className="flex items-center px-1.5 bg-obsidian/60">
                    {kind === "following" && alreadyFollowing ? (
                      <button
                        type="button"
                        disabled={unfollowingId === u.user_id}
                        onClick={() => void handleConfirmUnfollow(u)}
                        title={t.social.unfollow}
                        aria-label={`${t.social.unfollow} ${u.username}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-red-500/60 bg-red-500/15 hover:bg-red-500 text-red-400 hover:text-pure-white font-mono text-[10px] font-bold uppercase tracking-wider transition-colors rounded-none cursor-pointer disabled:opacity-50 disabled:cursor-wait whitespace-nowrap"
                      >
                        {unfollowingId === u.user_id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
                        ) : (
                          <UserMinus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span className="hidden sm:inline">{t.social.unfollow}</span>
                      </button>
                    ) : (
                      <FollowButton
                        targetUserId={u.user_id}
                        targetUsername={u.username}
                        initialFollowing={alreadyFollowing}
                        source="public_profile_social"
                        compact
                        onFollowChange={(next) => {
                          setMyFollowingIds((prev) => {
                            const updated = new Set(prev);
                            if (next) updated.add(u.user_id);
                            else updated.delete(u.user_id);
                            return updated;
                          });
                        }}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. ProfileActivityFeed (derivado solo de récords y partidas reales)        */
/* -------------------------------------------------------------------------- */

interface DerivedActivityItem {
  id: string;
  kind: "record" | "match";
  game_slug: string | null;
  game_title: string;
  system: string | null;
  mode?: string;
  score: number | null;
  duration_seconds?: number;
  rank?: number;
  verified?: boolean;
  timestamp: string | null;
  recordRef?: PublicHighScoreItem;
}

export function ProfileActivityFeed({
  highScores,
  recentMatches,
  onPlayReplay,
}: {
  highScores: PublicHighScoreItem[];
  recentMatches: PublicMatchItem[];
  onPlayReplay?: (record: PublicHighScoreItem) => void;
}) {
  const { locale, t } = useTranslation();
  const numberLocale = locale === "en" ? "en-US" : "es-ES";

  const items = React.useMemo<DerivedActivityItem[]>(() => {
    const fromRecords: DerivedActivityItem[] = highScores.map((rec) => ({
      id: `rec-${rec.game_id}`,
      kind: "record",
      game_slug: rec.game_slug,
      game_title: rec.game_title,
      system: rec.system,
      score: rec.score,
      rank: rec.rank,
      verified: rec.verification_status === "verified",
      timestamp: rec.achieved_at,
      recordRef: rec,
    }));

    const fromMatches: DerivedActivityItem[] = recentMatches.map((m) => ({
      id: `match-${m.id}`,
      kind: "match",
      game_slug: m.game_slug,
      game_title: m.game_title ?? "Partida arcade",
      system: m.system,
      mode: m.mode,
      score: m.score,
      duration_seconds: m.duration_seconds,
      timestamp: m.ended_at,
    }));

    return [...fromRecords, ...fromMatches]
      .sort((a, b) => {
        const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return tb - ta;
      })
      .slice(0, 6);
  }, [highScores, recentMatches]);

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <ProfileSectionHeader
        title={t.profile.publicView.activityFeedTitle}
        count={items.length}
        icon={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
      />

      {items.length === 0 ? (
        <div className="p-5 font-mono text-xs text-muted-gray bg-obsidian/50">
          {t.profile.publicView.activityEmpty}
        </div>
      ) : (
        <div className="divide-y divide-charcoal">
          {items.map((item) => {
            const isNetplay =
              item.kind === "match" && (item.mode || "").toLowerCase() !== "local";

            return (
              <div
                key={item.id}
                className="grid grid-cols-[40px_1fr_auto] items-stretch divide-x divide-charcoal bg-carbon hover:bg-graphite/60 transition-colors"
              >
                <div className="flex items-center justify-center bg-obsidian">
                  {item.kind === "record" ? (
                    <Trophy
                      className={cn(
                        "h-4 w-4",
                        item.verified ? "text-arcade-magenta" : "text-arcade-amber"
                      )}
                      aria-hidden="true"
                    />
                  ) : isNetplay ? (
                    <Wifi className="h-4 w-4 text-silver-gray" aria-hidden="true" />
                  ) : (
                    <Gamepad2 className="h-4 w-4 text-muted-gray" aria-hidden="true" />
                  )}
                </div>

                <div className="px-3 py-2.5 flex flex-col justify-center min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-display text-xs sm:text-sm font-bold text-pure-white truncate">
                      {item.game_title}
                    </span>
                    {item.kind === "record" && item.rank !== undefined && (
                      <span
                        className={cn(
                          "font-mono text-[10px] font-bold shrink-0",
                          getRankCellAccent(item.rank)
                        )}
                      >
                        #{item.rank}
                      </span>
                    )}
                    {item.verified && (
                      <ShieldCheck
                        className="h-3 w-3 text-arcade-magenta shrink-0"
                        aria-label={t.replays.verifiedBadge}
                      />
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] text-muted-gray tabular-nums">
                    <span className="uppercase">
                      {item.kind === "record"
                        ? t.profile.publicView.recordEventLabel
                        : (item.mode || "LOCAL").toUpperCase()}
                    </span>
                    {item.system && (
                      <>
                        <span>·</span>
                        <span className={getSystemAccentText(item.system)}>{item.system}</span>
                      </>
                    )}
                    {typeof item.duration_seconds === "number" && item.duration_seconds > 0 && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                          {formatPlayDuration(item.duration_seconds)}
                        </span>
                      </>
                    )}
                    {item.timestamp && (
                      <>
                        <span>·</span>
                        <span>{formatRelativeDate(item.timestamp, locale)}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-stretch divide-x divide-charcoal shrink-0">
                  {item.score !== null && item.score > 0 && (
                    <div className="px-3 flex items-center font-mono text-xs font-bold text-pure-white tabular-nums">
                      {item.score.toLocaleString(numberLocale)}
                    </div>
                  )}
                  {item.recordRef?.replay_path && onPlayReplay && (
                    <button
                      type="button"
                      onClick={() => onPlayReplay(item.recordRef!)}
                      aria-label="Replay"
                      className="w-10 flex items-center justify-center bg-obsidian hover:bg-arcade-magenta text-silver-gray hover:text-pure-white transition-colors cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. ProfileRecordCard (modos card y row)                                    */
/* -------------------------------------------------------------------------- */

export function ProfileRecordCard({
  record,
  mode = "card",
  copied = false,
  onPlayReplay,
  onShareReplay,
}: {
  record: PublicHighScoreItem;
  mode?: "card" | "row";
  copied?: boolean;
  onPlayReplay?: (record: PublicHighScoreItem) => void;
  onShareReplay?: (record: PublicHighScoreItem) => void;
}) {
  const { locale, t } = useTranslation();
  const numberLocale = locale === "en" ? "en-US" : "es-ES";
  const isVerified = record.verification_status === "verified";
  const hasReplay = Boolean(record.replay_path && record.replay_url);
  const gameHref = localizePath(`/games/${encodeURIComponent(record.game_slug)}`, locale);

  const coverSrc =
    record.cover_url?.trim() || `/images/covers/${record.game_slug}.webp`;
  const ingameSrc = `/images/games/${record.game_slug}/ingame.webp`;
  const iconSrc = `/images/games/${record.game_slug}/icon.webp`;

  const [iconFailed, setIconFailed] = React.useState(false);
  const [ingameFailed, setIngameFailed] = React.useState(false);

  if (mode === "row") {
    return (
      <div className="grid grid-cols-[48px_1fr_auto] sm:grid-cols-[48px_minmax(0,1.4fr)_100px_115px_120px_auto] items-stretch divide-x divide-charcoal bg-carbon hover:bg-graphite/60 transition-colors rounded-none">
        <div className="bg-pure-black p-1 flex items-center justify-center">
          <GameImage
            src={coverSrc}
            alt={record.game_title}
            containerClassName="relative h-11 w-9 bg-pure-black"
            className="h-full w-full object-cover object-top"
          />
        </div>

        <div className="px-3 py-2 flex flex-col justify-center min-w-0">
          <Link
            href={gameHref}
            onClick={() =>
              trackNavigation(gameHref, "public_profile_record", record.game_title)
            }
            className="font-display text-sm font-bold text-pure-white truncate hover:text-arcade-magenta transition-colors"
          >
            {record.game_title}
          </Link>
          <div className="flex items-center gap-2 font-mono text-[10px] text-muted-gray tabular-nums">
            <span className={cn("font-bold uppercase", getSystemAccentText(record.system))}>
              {record.system}
            </span>
            <span className="sm:hidden">· #{record.rank}</span>
            <span className="sm:hidden text-pure-white font-bold">
              {record.score.toLocaleString(numberLocale)}
            </span>
          </div>
        </div>

        <div className="hidden sm:flex px-2 items-center justify-center gap-1 font-mono text-[11px] tabular-nums">
          <Trophy className={cn("h-3 w-3 shrink-0", getRankCellAccent(record.rank))} aria-hidden="true" />
          <span className={cn("font-bold", getRankCellAccent(record.rank))}>
            #{record.rank}
          </span>
        </div>

        <div className="hidden sm:flex px-2 items-center justify-center font-mono text-[10px] font-bold uppercase tracking-wider">
          {isVerified ? (
            <span className="inline-flex items-center gap-1 text-arcade-magenta">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {t.replays.verifiedBadge}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-muted-gray">
              <Clock className="h-3 w-3" aria-hidden="true" />
              1CC
            </span>
          )}
        </div>

        <div className="hidden sm:flex px-3 items-center justify-end font-mono text-sm font-bold text-pure-white tabular-nums">
          {record.score.toLocaleString(numberLocale)}
        </div>

        <div className="flex items-stretch divide-x divide-charcoal">
          {hasReplay ? (
            <>
              <button
                type="button"
                onClick={() => onShareReplay?.(record)}
                aria-label={t.replays.shareAria}
                className="px-2.5 flex items-center justify-center bg-obsidian hover:bg-graphite text-silver-gray hover:text-pure-white transition-colors cursor-pointer"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-arcade-amber" />
                ) : (
                  <Share2 className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onPlayReplay?.(record)}
                className="px-3 flex items-center gap-1.5 bg-arcade-magenta hover:brightness-110 text-pure-white font-mono text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                <Play className="h-3 w-3 fill-current" />
                <span className="hidden sm:inline">Replay</span>
              </button>
            </>
          ) : (
            <div className="px-3 flex items-center justify-center font-mono text-[10px] text-muted-gray">
              —
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <article className="group flex h-full flex-col rounded-none border border-charcoal bg-carbon hover:border-arcade-magenta transition-colors overflow-hidden">
      <header className="flex items-stretch border-b border-charcoal bg-pure-black">
        <div className="shrink-0 w-11 flex items-center justify-center border-r border-charcoal bg-obsidian p-1.5">
          {iconFailed ? (
            <Gamepad2 className="h-5 w-5 text-muted-gray" aria-hidden="true" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={iconSrc}
              alt=""
              onError={() => setIconFailed(true)}
              className="h-7 w-7 object-contain [image-rendering:pixelated]"
            />
          )}
        </div>
        <div className="flex-1 min-w-0 px-3 py-2 flex flex-col justify-center">
          <Link
            href={gameHref}
            onClick={() =>
              trackNavigation(gameHref, "public_profile_record", record.game_title)
            }
            className="font-display text-sm font-bold leading-snug text-pure-white truncate group-hover:text-arcade-magenta transition-colors block"
          >
            {record.game_title}
          </Link>
          <p className="font-mono text-[10px] text-muted-gray tabular-nums truncate">
            <span className={cn("font-bold uppercase", getSystemAccentText(record.system))}>
              {record.system}
            </span>
            <span className="mx-1.5 text-charcoal">|</span>
            <span>{formatRelativeDate(record.achieved_at, locale)}</span>
          </p>
        </div>
        <div className="shrink-0 px-2.5 border-l border-charcoal bg-obsidian flex items-center justify-center gap-1 font-mono tabular-nums">
          <Trophy className={cn("h-3 w-3 shrink-0", getRankCellAccent(record.rank))} aria-hidden="true" />
          <span className={cn("text-xs font-bold", getRankCellAccent(record.rank))}>
            #{record.rank}
          </span>
        </div>
      </header>

      <div className="relative aspect-[16/9] w-full shrink-0 bg-obsidian overflow-hidden border-b border-charcoal">
        {ingameFailed ? (
          <GameImage
            src={coverSrc}
            alt={record.game_title}
            containerClassName="relative h-full w-full bg-obsidian"
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ingameSrc}
            alt={`${record.game_title} gameplay`}
            loading="lazy"
            onError={() => setIngameFailed(true)}
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
      </div>

      <div className="flex flex-1 items-stretch bg-carbon">
        <Link
          href={gameHref}
          onClick={() =>
            trackNavigation(gameHref, "public_profile_record", record.game_title)
          }
          className="relative z-20 -mt-12 w-[78px] shrink-0 bg-pure-black border-t-2 border-r border-carbon ring-1 ring-inset ring-pure-white/20 shadow-[0_-6px_20px_rgba(0,0,0,0.75)] overflow-hidden block"
        >
          <GameImage
            src={coverSrc}
            alt={record.game_title}
            containerClassName="relative h-full w-full min-h-[104px] bg-pure-black"
            className="h-full w-full object-cover object-top"
          />
        </Link>

        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex-1 grid grid-cols-2 divide-x divide-charcoal border-b border-charcoal bg-obsidian/70 font-mono tabular-nums">
            <div className="px-2 py-2 flex items-center justify-center text-[10px] font-bold uppercase tracking-wider min-w-0">
              {isVerified ? (
                <span className="inline-flex items-center gap-1 text-arcade-magenta truncate">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.replays.verifiedBadge}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-muted-gray truncate">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>1CC</span>
                </span>
              )}
            </div>
            <div className="px-2 py-2 flex items-center justify-center gap-1 min-w-0">
              <Trophy className="h-3.5 w-3.5 text-arcade-amber shrink-0" aria-hidden="true" />
              <span className="text-xs sm:text-sm font-bold text-pure-white truncate">
                {record.score.toLocaleString(numberLocale)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-[1fr_auto] divide-x divide-charcoal h-9 shrink-0">
            {hasReplay ? (
              <>
                <button
                  type="button"
                  onClick={() => onPlayReplay?.(record)}
                  className="inline-flex items-center justify-center gap-1.5 bg-arcade-magenta hover:brightness-110 font-display text-[11px] font-bold uppercase tracking-[0.16em] text-pure-white transition-all cursor-pointer"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Replay
                </button>
                <button
                  type="button"
                  onClick={() => onShareReplay?.(record)}
                  aria-label={t.replays.shareAria}
                  className="w-10 inline-flex items-center justify-center bg-obsidian hover:bg-graphite text-silver-gray hover:text-pure-white transition-colors cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-arcade-amber" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </>
            ) : (
              <div className="col-span-2 flex items-center justify-center bg-obsidian/70 font-mono text-[10px] uppercase tracking-wider text-muted-gray">
                {t.profile.publicView.noReplay}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. ProfilePaginationBar                                                    */
/* -------------------------------------------------------------------------- */

export function ProfilePaginationBar({
  page,
  totalPages,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
}: {
  page: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  if (totalPages <= 1) return null;

  const label = t.profile.publicView.pageOfTemplate
    .replace("{page}", String(page))
    .replace("{total}", String(totalPages));

  return (
    <div className="grid grid-cols-[auto_1fr_auto] items-stretch divide-x divide-charcoal border-t border-charcoal bg-pure-black font-mono text-[11px] uppercase tracking-wider rounded-none">
      <button
        type="button"
        disabled={!hasPrev}
        onClick={onPrev}
        className="px-3.5 py-2.5 inline-flex items-center gap-1.5 bg-obsidian hover:bg-graphite text-silver-gray hover:text-pure-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
      >
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t.profile.publicView.prevPage}</span>
      </button>

      <div className="px-3 py-2.5 flex items-center justify-center text-muted-gray tabular-nums">
        {label}
      </div>

      <button
        type="button"
        disabled={!hasNext}
        onClick={onNext}
        className="px-3.5 py-2.5 inline-flex items-center gap-1.5 bg-obsidian hover:bg-graphite text-silver-gray hover:text-pure-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
      >
        <span>{t.profile.publicView.nextPage}</span>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
