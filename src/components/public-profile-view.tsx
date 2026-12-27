"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Icon } from "@iconify/react";
import {
  ArrowLeft,
  CalendarDays,
  Download,
  Layers,
  LayoutGrid,
  List,
  Lock,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ArcadeRankProgress } from "@/components/ui/arcade-rank-progress";
import { StreakBadge } from "@/components/ui/streak-badge";
import { HeadToHeadRivalryCard } from "@/components/profile/head-to-head-rivalry-card";
import { useAuth } from "@/components/auth/auth-context";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { ensureGameIconsRegistered } from "@/lib/game-icons-registry";
import {
  computeHeadToHeadRivalry,
  type HeadToHeadSummary,
  type RivalryScoreEntry,
} from "@/lib/rivalry-utils";
import { downloadShareCardPng } from "@/lib/share-card-png";
import { buildShareUrlWithRef } from "@/lib/share-url";
import { copyShareUrlWithTracking } from "@/lib/share-tracking";
import { trackMissionEvent } from "@/lib/mission-events";
import {
  extractThemeAccentColor,
  resolveAvatarFrameClasses,
} from "@/lib/cosmetics-styles";

const ReplayPlayerModal = dynamic(
  () =>
    import("@/components/replay-player-modal").then(
      (m) => m.ReplayPlayerModal
    ),
  { ssr: false }
);
import { ActivityHeatmap } from "@/components/ui/activity-heatmap";
import {
  ProfileActivityFeed,
  ProfileBadgesPanel,
  ProfileCoverBanner,
  ProfileIdentityHeader,
  ProfilePaginationBar,
  ProfileRecordCard,
  ProfileSectionHeader,
  ProfileSocialLinksPanel,
  ProfileSocialNetworkPanel,
  ProfileStatsPanel,
} from "@/components/profile/public-profile-parts";
import { trackModal, trackShare } from "@/lib/analytics";
import { addBreadcrumb } from "@/lib/diagnostics";
import { buildActivityHeatmapData } from "@/lib/activity-heatmap";
import { paginateItems } from "@/lib/profile-pagination";
import { type LatestReplayItem } from "@/lib/arcade-stats";
import {
  type PublicHighScoreItem,
  type PublicWebProfile,
  computeArcadeBadges,
  resolveSocialLinks,
  toReplayModalItem,
} from "@/lib/arcade-profile";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const RECORDS_PER_PAGE = 6;

export function PublicProfileView({
  profile,
  isSupporter,
}: {
  profile: PublicWebProfile;
  isSupporter?: boolean;
}) {
  const { locale, t } = useTranslation();
  ensureGameIconsRegistered();
  const { user, profile: myProfile } = useAuth();
  const [rivalry, setRivalry] = React.useState<HeadToHeadSummary | null>(null);
  const [activeReplay, setActiveReplay] =
    React.useState<LatestReplayItem | null>(null);
  const [copiedReplayId, setCopiedReplayId] = React.useState<string | null>(null);
  const [copiedProfile, setCopiedProfile] = React.useState(false);
  const [followersCount, setFollowersCount] = React.useState(profile.followers_count);
  const [recordsMode, setRecordsMode] = React.useState<"card" | "row">("card");
  const [recordsPage, setRecordsPage] = React.useState(1);
  const [extras, setExtras] = React.useState<{
    clan?: { tag: string; name: string; slug: string } | null;
    equipped_cosmetics?: Array<{
      id: string;
      slot: "avatar_frame" | "profile_title" | "profile_banner" | "profile_theme";
      label_es: string;
      label_en: string;
      css_token?: string | null;
    }>;
    streak?: { current_weeks: number; best_weeks: number; last_active_iso_week?: string | null };
    collections?: Array<{ id: string; slug: string; title: string; description: string }>;
    gotw_medals?: Array<{ week_id: string; rank: number; medal_id: string }>;
    bounties_won?: number;
  } | null>(null);

  React.useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    supabase
      .rpc("get_public_profile_extras", { p_username: profile.username })
      .then(
        ({ data }) => {
          if (active && data && typeof data === "object") {
            setExtras(data as typeof extras);
          }
        },
        () => {
          // Non-fatal
        }
      );
    return () => {
      active = false;
    };
  }, [profile.username]);

  const userId = user?.id;
  const myUsername = myProfile?.username;
  React.useEffect(() => {
    if (!userId || profile.is_private || !profile.high_scores?.length) {
      void Promise.resolve().then(() => setRivalry(null));
      return;
    }
    if (myUsername && myUsername.toLowerCase() === profile.username.toLowerCase()) {
      void Promise.resolve().then(() => setRivalry(null));
      return;
    }
    let active = true;
    const supabase = getSupabaseBrowserClient();
    supabase
      .from("high_scores")
      .select("score, games(slug, title)")
      .eq("user_id", userId)
      .limit(200)
      .then(
        ({ data, error }) => {
          if (!active || error || !Array.isArray(data)) return;
          const myScores: RivalryScoreEntry[] = data.map((row) => {
            const g = row.games as unknown as { slug?: string; title?: string } | null;
            return {
              game_slug: g?.slug || "",
              game_title: g?.title || "",
              score: Number(row.score ?? 0),
            };
          });
          const theirScores: RivalryScoreEntry[] = profile.high_scores.map((hs) => ({
            game_slug: hs.game_slug,
            game_title: hs.game_title,
            score: Number(hs.score ?? 0),
          }));
          setRivalry(computeHeadToHeadRivalry(myScores, theirScores));
        },
        () => undefined
      );
    return () => {
      active = false;
    };
  }, [userId, myUsername, profile.is_private, profile.username, profile.high_scores]);

  const equippedTitle = extras?.equipped_cosmetics?.find((c) => c.slot === "profile_title");
  const equippedFrame = extras?.equipped_cosmetics?.find((c) => c.slot === "avatar_frame");
  const equippedBanner = extras?.equipped_cosmetics?.find((c) => c.slot === "profile_banner");
  const equippedTheme = extras?.equipped_cosmetics?.find((c) => c.slot === "profile_theme");
  const themeAccent = extractThemeAccentColor(equippedTheme?.css_token);
  const avatarFrameClass = resolveAvatarFrameClasses(equippedFrame?.id, equippedFrame?.css_token);
  const equippedTitleLabel = equippedTitle
    ? locale === "en" ? equippedTitle.label_en : equippedTitle.label_es
    : null;

  const recordsSectionRef = React.useRef<HTMLElement | null>(null);

  const badges = React.useMemo(
    () =>
      computeArcadeBadges(profile, {
        streakWeeks: extras?.streak?.best_weeks ?? extras?.streak?.current_weeks ?? 0,
        gotwMedals: extras?.gotw_medals ?? [],
        bountiesWon: extras?.bounties_won ?? 0,
      }),
    [profile, extras]
  );
  const socialLinks = React.useMemo(
    () => resolveSocialLinks(profile.social_links),
    [profile.social_links]
  );

  const heatmapData = React.useMemo(() => {
    const timestamps: Array<string | null | undefined> = [];
    for (const rec of profile.high_scores) timestamps.push(rec.achieved_at);
    for (const match of profile.recent_matches) timestamps.push(match.ended_at);
    return buildActivityHeatmapData({ timestamps, weeks: 12 });
  }, [profile.high_scores, profile.recent_matches]);

  const paginatedRecords = React.useMemo(
    () => paginateItems(profile.high_scores, recordsPage, RECORDS_PER_PAGE),
    [profile.high_scores, recordsPage]
  );

  const handleShareProfile = async () => {
    const rawUrl = `${window.location.origin}${localizePath(`/u/${encodeURIComponent(profile.username)}`, locale)}`;
    const url = buildShareUrlWithRef(rawUrl, myProfile?.username);
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${profile.username} — bald.dog ARCADE`,
          url,
        });
        trackShare("profile", profile.username, "native");
        if (myProfile?.username) trackMissionEvent("share_link", { source: "public_profile" });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await copyShareUrlWithTracking(rawUrl, myProfile?.username, "public_profile");
    setCopiedProfile(true);
    setTimeout(() => setCopiedProfile(false), 2000);
    trackShare("profile", profile.username, "clipboard");
  };

  const handleShareReplay = async (rec: PublicHighScoreItem) => {
    const replayItem = toReplayModalItem(profile, rec);
    if (!replayItem) return;
    const rawUrl = `${window.location.origin}${localizePath(`/replays/${encodeURIComponent(replayItem.id)}`, locale)}`;
    const url = buildShareUrlWithRef(rawUrl, myProfile?.username);
    const text = t.home.latestReplays.shareTextTemplate
      .replace("{username}", replayItem.username)
      .replace("{game}", replayItem.game_title)
      .replace(
        "{score}",
        replayItem.score.toLocaleString(locale === "en" ? "en-US" : "es-ES")
      );
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${replayItem.game_title} — bald.dog ARCADE`,
          text,
          url,
        });
        trackShare("replay", replayItem.id, "native");
        if (myProfile?.username) trackMissionEvent("share_link", { source: "profile_replay" });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await copyShareUrlWithTracking(rawUrl, myProfile?.username, "profile_replay");
    setCopiedReplayId(rec.game_id);
    setTimeout(
      () => setCopiedReplayId((prev) => (prev === rec.game_id ? null : prev)),
      2000
    );
    trackShare("replay", replayItem.id, "clipboard");
  };

  const handlePlayReplay = (rec: PublicHighScoreItem) => {
    const replayItem = toReplayModalItem(profile, rec);
    if (!replayItem) return;
    setActiveReplay(replayItem);
    trackModal("replay_player", "open", replayItem.game_slug);
  };

  const handlePageChange = (nextPage: number) => {
    setRecordsPage(nextPage);
    addBreadcrumb("public_profile", `records_page:${nextPage}`);
    recordsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const resolvedSupporter =
    isSupporter ?? (profile as { is_supporter?: boolean }).is_supporter;

  return (
    <div
      className="min-h-screen flex flex-col bg-obsidian text-pure-white"
      style={themeAccent ? ({ ["--profile-accent" as string]: themeAccent } as React.CSSProperties) : undefined}
    >
      {/* Barra superior obligatoria según AGENTS.md */}
      <div className="border-b border-charcoal bg-pure-black">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Link
              href={localizePath("/", locale)}
              className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {t.common.back}
            </Link>
            <span className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
              {t.profile.publicView.badge}
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: t.navbar.home, href: localizePath("/", locale) },
              { label: profile.username },
            ]}
          />
        </div>
      </div>

      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
        {/* Hero unificado con portada WebP compartida */}
        <section
          className={cn(
            "border bg-carbon rounded-none",
            equippedFrame ? "border-arcade-amber/70" : "border-charcoal"
          )}
          style={themeAccent ? { borderTopColor: themeAccent, borderTopWidth: 2 } : undefined}
        >
          <ProfileCoverBanner
            username={profile.username}
            bannerCosmeticId={equippedBanner?.id ?? null}
            copied={copiedProfile}
            onShareProfile={() => void handleShareProfile()}
          />
          <ProfileIdentityHeader
            username={profile.username}
            avatarSeed={profile.avatar_seed}
            countryCode={profile.country_code}
            bio={profile.bio}
            globalPoints={profile.global_points}
            globalRank={profile.global_rank}
            clanTag={extras?.clan?.tag ?? null}
            avatarFrameClass={avatarFrameClass}
            profileTitle={equippedTitleLabel}
            isSupporter={resolvedSupporter}
            isPrivate={profile.is_private}
            onFollowChange={(isNowFollowing) =>
              setFollowersCount((c) => Math.max(0, c + (isNowFollowing ? 1 : -1)))
            }
          />
          <div className="px-4 sm:px-5 py-2.5 border-t border-charcoal bg-obsidian/70 flex flex-wrap items-center gap-2.5">
            {extras?.clan && (
              <Link
                href={localizePath(`/clan/${encodeURIComponent(extras.clan.slug)}`, locale)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-carbon border border-arcade-cyan/50 hover:border-arcade-cyan font-mono text-[11px] font-bold text-arcade-cyan"
              >
                [{extras.clan.tag}] {extras.clan.name}
              </Link>
            )}
            {equippedTitle && (
              <span
                className="px-2.5 py-1 bg-carbon border font-mono text-[11px] font-bold uppercase"
                style={{
                  color: "var(--profile-accent, #FF8A00)",
                  borderColor: "color-mix(in srgb, var(--profile-accent, #FF8A00) 55%, transparent)",
                  backgroundColor: "color-mix(in srgb, var(--profile-accent, #FF8A00) 10%, transparent)",
                }}
              >
                {locale === "en" ? equippedTitle.label_en : equippedTitle.label_es}
              </span>
            )}
            {equippedBanner && (
              <span className="px-2 py-1 bg-carbon border border-charcoal font-mono text-[10px] text-silver-gray uppercase">
                {locale === "en" ? equippedBanner.label_en : equippedBanner.label_es}
              </span>
            )}
            {(extras?.streak?.current_weeks ?? 0) > 0 && (
              <StreakBadge
                currentWeeks={extras?.streak?.current_weeks ?? 0}
                locale={locale}
                isSafeThisWeek
              />
            )}
            <button
              type="button"
              onClick={() => {
                downloadShareCardPng({
                  filename: `balddog-profile-${profile.username}.png`,
                  kicker: "ARCADE PLAYER PROFILE",
                  title: `@${profile.username}`,
                  subtitle: `${extras?.clan ? `[${extras.clan.tag}] ` : ""}${profile.total_1cc} 1CC · ${extras?.streak?.current_weeks ?? 0}w streak`,
                  metric: `${profile.global_points.toLocaleString(locale === "en" ? "en-US" : "es-ES")} PTS`,
                  accentColor: themeAccent || "#FF8A00",
                });
                trackMissionEvent("share_link", { source: "profile_png_card" });
              }}
              className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 bg-carbon border border-charcoal hover:border-arcade-amber font-mono text-[10px] uppercase text-silver-gray hover:text-pure-white rounded-none cursor-pointer"
            >
              <Download className="h-3 w-3" aria-hidden="true" />
              {locale === "en" ? "PNG Card" : "Tarjeta PNG"}
            </button>
          </div>
          {profile.is_private && (
            <div className="grid grid-cols-[44px_1fr] items-stretch divide-x divide-charcoal bg-obsidian">
              <div className="flex items-center justify-center bg-pure-black">
                <Lock className="h-4 w-4 text-muted-gray" aria-hidden="true" />
              </div>
              <p className="px-4 py-3 font-mono text-xs text-muted-gray">
                {t.profile.publicView.privateNotice}
              </p>
            </div>
          )}
        </section>

        {/* Layout B · Social Feed First */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Rail izquierdo */}
          <aside className="lg:col-span-4 space-y-6">
            <ProfileStatsPanel
              followersCount={followersCount}
              followingCount={profile.following_count}
              totalPlaySeconds={profile.total_play_seconds}
              totalPlays={profile.total_plays}
              total1cc={profile.total_1cc}
              podiums={profile.podiums}
              verifiedReplays={profile.verified_replays}
              netplayMatches={profile.netplay_matches}
              isPrivate={profile.is_private}
            />

            <section
              className="border border-charcoal bg-carbon rounded-none"
              style={
                themeAccent
                  ? { borderTopColor: "var(--profile-accent, #FF8A00)", borderTopWidth: 2 }
                  : undefined
              }
            >
              <ProfileSectionHeader
                title={t.profile.publicView.rankProgressTitle}
                icon={<TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />}
              />
              <ArcadeRankProgress globalPoints={profile.global_points} />
            </section>

            {!profile.is_private && (
              <section className="border border-charcoal bg-carbon rounded-none">
                <ProfileSectionHeader
                  title={t.profile.publicView.activityHeatmapTitle}
                  icon={<CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />}
                />
                <ActivityHeatmap data={heatmapData} />
              </section>
            )}

            {!profile.is_private && (
              <ProfileSocialLinksPanel links={socialLinks} />
            )}

            <ProfileBadgesPanel badges={badges} />

            {!profile.is_private && (extras?.gotw_medals?.length ?? 0) > 0 && (
              <section className="border border-charcoal bg-carbon rounded-none">
                <ProfileSectionHeader
                  title={locale === "en" ? "GOTW Medals" : "Medallas GOTW"}
                  icon={<Icon icon="game-icons:laurel-crown" className="h-3.5 w-3.5 text-arcade-amber" aria-hidden="true" />}
                />
                <div className="p-3 grid grid-cols-3 gap-2">
                  {extras!.gotw_medals!.slice(0, 9).map((m) => {
                    const isGold = m.medal_id === "gotw_gold" || m.rank === 1;
                    const isSilver = m.medal_id === "gotw_silver" || m.rank === 2;
                    const iconName = isGold
                      ? "game-icons:laurel-crown"
                      : isSilver
                        ? "game-icons:podium-second"
                        : "game-icons:podium-third";
                    const colorClass = isGold
                      ? "text-arcade-amber border-arcade-amber/40 bg-arcade-amber/10"
                      : isSilver
                        ? "text-silver-gray border-silver-gray/40 bg-silver-gray/10"
                        : "text-amber-600 border-amber-600/40 bg-amber-600/10";
                    const label = isGold
                      ? locale === "en" ? "Gold" : "Oro"
                      : isSilver
                        ? locale === "en" ? "Silver" : "Plata"
                        : locale === "en" ? "Bronze" : "Bronce";
                    return (
                      <div
                        key={`${m.week_id}-${m.rank}`}
                        className={`flex flex-col items-center justify-center gap-1 p-2 border rounded-none ${colorClass}`}
                      >
                        <Icon icon={iconName} className="h-5 w-5" aria-hidden="true" />
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider">
                          {label} #{m.rank}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {!profile.is_private && (extras?.bounties_won ?? 0) > 0 && (
              <section className="border border-charcoal bg-carbon rounded-none">
                <ProfileSectionHeader
                  title={locale === "en" ? "Bounty Hunter Trophies" : "Trofeos Cazarrecompensas"}
                  icon={<Icon icon="game-icons:bullseye" className="h-3.5 w-3.5 text-arcade-magenta" aria-hidden="true" />}
                />
                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="h-10 w-10 bg-arcade-magenta/10 border border-arcade-magenta/40 flex items-center justify-center text-arcade-magenta shrink-0">
                      <Icon icon="game-icons:bullseye" className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="font-display text-lg font-bold text-pure-white tabular-nums leading-none">
                        {extras!.bounties_won}
                      </div>
                      <div className="font-mono text-[10px] uppercase text-muted-gray mt-0.5">
                        {locale === "en"
                          ? extras!.bounties_won === 1 ? "Bounty Claimed" : "Bounties Claimed"
                          : extras!.bounties_won === 1 ? "Bounty Cobrado" : "Bounties Cobrados"}
                      </div>
                    </div>
                  </div>
                  <Link
                    href={localizePath("/games/bounties", locale)}
                    className="px-2.5 py-1 bg-obsidian border border-arcade-magenta/40 hover:border-arcade-magenta font-mono text-[10px] font-bold uppercase text-arcade-magenta rounded-none"
                  >
                    {locale === "en" ? "View" : "Ver"} →
                  </Link>
                </div>
              </section>
            )}

            {!profile.is_private && (extras?.collections?.length ?? 0) > 0 && (
              <section className="border border-charcoal bg-carbon rounded-none">
                <ProfileSectionHeader
                  title={locale === "en" ? "Public Collections" : "Colecciones Públicas"}
                  icon={<Layers className="h-3.5 w-3.5" aria-hidden="true" />}
                />
                <div className="divide-y divide-charcoal">
                  {extras!.collections!.map((col) => (
                    <Link
                      key={col.id}
                      href={localizePath(`/games/collections?collection=${encodeURIComponent(col.slug)}`, locale)}
                      className="block px-4 py-3 hover:bg-obsidian transition-colors"
                    >
                      <div className="font-display text-xs font-bold text-pure-white hover:text-arcade-amber">
                        {col.title}
                      </div>
                      {col.description && (
                        <p className="text-[11px] text-muted-gray mt-0.5 line-clamp-2">
                          {col.description}
                        </p>
                      )}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <ProfileSocialNetworkPanel
              targetUsername={profile.username}
              followersCount={followersCount}
              followingCount={profile.following_count}
            />
          </aside>

          {/* Columna derecha: Feed + Récords 1CC paginados */}
          <div className="lg:col-span-8 space-y-6">
            {!profile.is_private && rivalry && rivalry.commonGamesCount > 0 && (
              <HeadToHeadRivalryCard
                rivalUsername={profile.username}
                summary={rivalry}
                locale={locale}
              />
            )}

            {!profile.is_private && (
              <ProfileActivityFeed
                highScores={profile.high_scores}
                recentMatches={profile.recent_matches}
                onPlayReplay={handlePlayReplay}
              />
            )}

            <section
              ref={recordsSectionRef}
              className="border border-charcoal bg-carbon rounded-none scroll-mt-20"
            >
              <ProfileSectionHeader
                title={t.profile.publicView.recordsTitle}
                count={profile.high_scores.length}
                icon={<Trophy className="h-3.5 w-3.5" aria-hidden="true" />}
                right={
                  <div className="flex items-stretch divide-x divide-charcoal border-l border-charcoal h-full">
                    <button
                      type="button"
                      onClick={() => {
                        setRecordsMode("card");
                        addBreadcrumb("public_profile", "records_mode:card");
                      }}
                      aria-label={t.profile.publicView.viewCardsAria}
                      aria-pressed={recordsMode === "card"}
                      className={cn(
                        "px-3 flex items-center justify-center transition-colors cursor-pointer",
                        recordsMode === "card"
                          ? "bg-carbon text-arcade-magenta"
                          : "bg-pure-black text-muted-gray hover:text-pure-white"
                      )}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecordsMode("row");
                        addBreadcrumb("public_profile", "records_mode:row");
                      }}
                      aria-label={t.profile.publicView.viewRowsAria}
                      aria-pressed={recordsMode === "row"}
                      className={cn(
                        "px-3 flex items-center justify-center transition-colors cursor-pointer",
                        recordsMode === "row"
                          ? "bg-carbon text-arcade-magenta"
                          : "bg-pure-black text-muted-gray hover:text-pure-white"
                      )}
                    >
                      <List className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                }
              />

              {profile.high_scores.length === 0 ? (
                <div className="p-5 font-mono text-xs text-muted-gray bg-obsidian/50">
                  {t.profile.publicView.noRecordsYet}
                </div>
              ) : recordsMode === "row" ? (
                <div className="divide-y divide-charcoal">
                  {paginatedRecords.items.map((rec) => (
                    <ProfileRecordCard
                      key={rec.game_id}
                      record={rec}
                      mode="row"
                      copied={copiedReplayId === rec.game_id}
                      onPlayReplay={handlePlayReplay}
                      onShareReplay={(target) => void handleShareReplay(target)}
                    />
                  ))}
                </div>
              ) : (
                <div className="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-obsidian/50">
                  {paginatedRecords.items.map((rec) => (
                    <ProfileRecordCard
                      key={rec.game_id}
                      record={rec}
                      mode="card"
                      copied={copiedReplayId === rec.game_id}
                      onPlayReplay={handlePlayReplay}
                      onShareReplay={(target) => void handleShareReplay(target)}
                    />
                  ))}
                </div>
              )}

              <ProfilePaginationBar
                page={paginatedRecords.page}
                totalPages={paginatedRecords.totalPages}
                hasPrev={paginatedRecords.hasPrev}
                hasNext={paginatedRecords.hasNext}
                onPrev={() => handlePageChange(paginatedRecords.page - 1)}
                onNext={() => handlePageChange(paginatedRecords.page + 1)}
              />
            </section>
          </div>
        </div>
      </main>

      {activeReplay && (
        <ReplayPlayerModal
          replay={activeReplay}
          onClose={() => setActiveReplay(null)}
        />
      )}
    </div>
  );
}
