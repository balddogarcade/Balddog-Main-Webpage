"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  LayoutGrid,
  List,
  Lock,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ArcadeRankProgress } from "@/components/ui/arcade-rank-progress";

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
  const [activeReplay, setActiveReplay] =
    React.useState<LatestReplayItem | null>(null);
  const [copiedReplayId, setCopiedReplayId] = React.useState<string | null>(null);
  const [copiedProfile, setCopiedProfile] = React.useState(false);
  const [followersCount, setFollowersCount] = React.useState(profile.followers_count);
  const [recordsMode, setRecordsMode] = React.useState<"card" | "row">("card");
  const [recordsPage, setRecordsPage] = React.useState(1);

  const recordsSectionRef = React.useRef<HTMLElement | null>(null);

  const badges = React.useMemo(() => computeArcadeBadges(profile), [profile]);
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
    const url = `${window.location.origin}${localizePath(`/u/${encodeURIComponent(profile.username)}`, locale)}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${profile.username} — bald.dog ARCADE`,
          url,
        });
        trackShare("profile", profile.username, "native");
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedProfile(true);
      setTimeout(() => setCopiedProfile(false), 2000);
      trackShare("profile", profile.username, "clipboard");
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleShareReplay = async (rec: PublicHighScoreItem) => {
    const replayItem = toReplayModalItem(profile, rec);
    if (!replayItem) return;
    const url = `${window.location.origin}${localizePath(`/replays/${encodeURIComponent(replayItem.id)}`, locale)}`;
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
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedReplayId(rec.game_id);
      setTimeout(
        () => setCopiedReplayId((prev) => (prev === rec.game_id ? null : prev)),
        2000
      );
      trackShare("replay", replayItem.id, "clipboard");
    } catch {
      // Ignore clipboard errors
    }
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
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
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
        <section className="border border-charcoal bg-carbon rounded-none">
          <ProfileCoverBanner
            username={profile.username}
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
            isSupporter={resolvedSupporter}
            isPrivate={profile.is_private}
            onFollowChange={(isNowFollowing) =>
              setFollowersCount((c) => Math.max(0, c + (isNowFollowing ? 1 : -1)))
            }
          />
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

            <section className="border border-charcoal bg-carbon rounded-none">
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

            <ProfileSocialNetworkPanel
              targetUsername={profile.username}
              followersCount={followersCount}
              followingCount={profile.following_count}
            />
          </aside>

          {/* Columna derecha: Feed + Récords 1CC paginados */}
          <div className="lg:col-span-8 space-y-6">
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
