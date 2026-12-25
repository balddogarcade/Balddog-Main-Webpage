"use client";

import * as React from "react";
import {
  Activity,
  ArrowLeft,
  Award,
  Globe,
  LayoutGrid,
  List,
  Trophy,
  Users,
} from "lucide-react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import {
  computeArcadeBadges,
  resolveSocialLinks,
} from "@/lib/arcade-profile";
import { useTranslation } from "@/components/i18n/locale-context";
import { cn } from "@/lib/utils";
import {
  type ProfileStoryData,
  type SocialConnectionMock,
  mockFollowersList,
  mockFollowingList,
} from "@/stories/fixtures/profile-mocks";
import {
  ProfileActivityRow,
  ProfileBadgesMatrix,
  ProfileCoverBanner,
  ProfileIdentityHeader,
  ProfilePrivateNotice,
  ProfileRecordCard,
  ProfileSectionHeader,
  ProfileSocialLinksRow,
  ProfileSocialUserRow,
  ProfileStatsGrid,
  ProfileTabsBar,
  type ProfileTabKey,
  buildActivityFromProfile,
} from "./profile-primitives";

export interface ProfileLayoutProps {
  profile: ProfileStoryData;
  initialRecordsMode?: "card" | "row";
  initialTab?: ProfileTabKey;
  scanlinesOnCover?: boolean;
}

/* -------------------------------------------------------------------------- */
/* Shell obligatorio según AGENTS.md                                          */
/* -------------------------------------------------------------------------- */

function ProfilePageShell({
  username,
  children,
}: {
  username: string;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <div className="border-b border-charcoal bg-pure-black">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <a
              href="#home"
              onClick={(e) => e.preventDefault()}
              className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {t.common.back}
            </a>
            <span className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
              {t.profile.publicView.badge}
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: t.navbar.home, href: "#home" },
              { label: username },
            ]}
          />
        </div>
      </div>

      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
        {children}
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Hook compartido para estado interactivo de las propuestas en Storybook     */
/* -------------------------------------------------------------------------- */

function useProfileSandboxState(
  profile: ProfileStoryData,
  initialRecordsMode: "card" | "row" = "card",
  initialTab: ProfileTabKey = "overview"
) {
  const [isFollowing, setIsFollowing] = React.useState(false);
  const [followersDelta, setFollowersDelta] = React.useState(0);
  const [copied, setCopied] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<ProfileTabKey>(initialTab);
  const [recordsMode, setRecordsMode] = React.useState<"card" | "row">(
    initialRecordsMode
  );
  const [socialKind, setSocialKind] = React.useState<"followers" | "following">(
    "followers"
  );
  const [followers, setFollowers] =
    React.useState<SocialConnectionMock[]>(mockFollowersList);
  const [following, setFollowing] =
    React.useState<SocialConnectionMock[]>(mockFollowingList);

  const [prevInitialMode, setPrevInitialMode] = React.useState(initialRecordsMode);
  if (initialRecordsMode !== prevInitialMode) {
    setPrevInitialMode(initialRecordsMode);
    setRecordsMode(initialRecordsMode);
  }

  const handleToggleFollow = () => {
    setIsFollowing((prev) => {
      const next = !prev;
      setFollowersDelta((d) => d + (next ? 1 : -1));
      return next;
    });
  };

  const handleShare = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSelectSocial = (kind: "followers" | "following") => {
    setSocialKind(kind);
    setActiveTab("social");
  };

  const handleToggleConnectionFollow = (userId: string) => {
    const toggle = (list: SocialConnectionMock[]) =>
      list.map((u) =>
        u.user_id === userId ? { ...u, is_following: !u.is_following } : u
      );
    setFollowers(toggle);
    setFollowing(toggle);
  };

  return {
    isFollowing,
    followersCount: Math.max(0, profile.followers_count + followersDelta),
    copied,
    activeTab,
    setActiveTab,
    recordsMode,
    setRecordsMode,
    socialKind,
    setSocialKind,
    socialList: socialKind === "followers" ? followers : following,
    handleToggleFollow,
    handleShare,
    handleSelectSocial,
    handleToggleConnectionFollow,
  };
}

function RecordsModeToggle({
  mode,
  onChange,
}: {
  mode: "card" | "row";
  onChange: (mode: "card" | "row") => void;
}) {
  return (
    <div className="flex items-stretch divide-x divide-charcoal border-l border-charcoal h-full">
      <button
        type="button"
        onClick={() => onChange("card")}
        aria-label="Vista tarjetas"
        aria-pressed={mode === "card"}
        className={cn(
          "px-3 flex items-center justify-center transition-colors cursor-pointer",
          mode === "card"
            ? "bg-carbon text-arcade-magenta"
            : "bg-pure-black text-muted-gray hover:text-pure-white"
        )}
      >
        <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onChange("row")}
        aria-label="Vista tabla"
        aria-pressed={mode === "row"}
        className={cn(
          "px-3 flex items-center justify-center transition-colors cursor-pointer",
          mode === "row"
            ? "bg-carbon text-arcade-magenta"
            : "bg-pure-black text-muted-gray hover:text-pure-white"
        )}
      >
        <List className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function SocialListPanel({
  socialKind,
  onChangeKind,
  followersCount,
  followingCount,
  list,
  onToggleFollow,
  isEn,
}: {
  socialKind: "followers" | "following";
  onChangeKind: (kind: "followers" | "following") => void;
  followersCount: number;
  followingCount: number;
  list: SocialConnectionMock[];
  onToggleFollow: (userId: string) => void;
  isEn: boolean;
}) {
  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <ProfileSectionHeader
        title={isEn ? "SOCIAL NETWORK" : "RED SOCIAL"}
        icon={<Users className="h-3.5 w-3.5" aria-hidden="true" />}
        right={
          <div className="flex items-stretch divide-x divide-charcoal border-l border-charcoal font-mono text-[10px] font-bold uppercase">
            <button
              type="button"
              onClick={() => onChangeKind("followers")}
              className={cn(
                "px-3 py-2 cursor-pointer transition-colors",
                socialKind === "followers"
                  ? "bg-carbon text-pure-white shadow-[inset_0_-2px_0_#FF2A85]"
                  : "bg-pure-black text-muted-gray hover:text-pure-white"
              )}
            >
              {isEn ? "Followers" : "Seguidores"} ({followersCount})
            </button>
            <button
              type="button"
              onClick={() => onChangeKind("following")}
              className={cn(
                "px-3 py-2 cursor-pointer transition-colors",
                socialKind === "following"
                  ? "bg-carbon text-pure-white shadow-[inset_0_-2px_0_#FF2A85]"
                  : "bg-pure-black text-muted-gray hover:text-pure-white"
              )}
            >
              {isEn ? "Following" : "Siguiendo"} ({followingCount})
            </button>
          </div>
        }
      />
      <div className="divide-y divide-charcoal">
        {list.map((u) => (
          <ProfileSocialUserRow
            key={u.user_id}
            user={u}
            onToggleFollow={onToggleFollow}
          />
        ))}
      </div>
    </section>
  );
}

function RecordsSection({
  records,
  mode,
  onChangeMode,
  isEn,
  gridColsClass = "grid-cols-1 sm:grid-cols-2",
  flushContainer = true,
}: {
  records: ProfileStoryData["high_scores"];
  mode: "card" | "row";
  onChangeMode?: (mode: "card" | "row") => void;
  isEn: boolean;
  gridColsClass?: string;
  flushContainer?: boolean;
}) {
  return (
    <section
      className={cn(
        "bg-carbon rounded-none",
        flushContainer && "border border-charcoal"
      )}
    >
      <ProfileSectionHeader
        title={isEn ? "1CC RECORDS" : "RÉCORDS 1CC"}
        count={records.length}
        icon={<Trophy className="h-3.5 w-3.5" aria-hidden="true" />}
        right={
          onChangeMode ? (
            <RecordsModeToggle mode={mode} onChange={onChangeMode} />
          ) : undefined
        }
      />

      {records.length === 0 ? (
        <div className="p-5 font-mono text-xs text-muted-gray bg-obsidian/50">
          {isEn
            ? "No verified 1CC records yet."
            : "Aún no hay récords 1CC registrados."}
        </div>
      ) : mode === "row" ? (
        <div className="divide-y divide-charcoal">
          {records.map((rec) => (
            <ProfileRecordCard key={rec.game_id} record={rec} mode="row" />
          ))}
        </div>
      ) : (
        <div className={cn("p-3 sm:p-4 grid gap-4 bg-obsidian/50", gridColsClass)}>
          {records.map((rec) => (
            <ProfileRecordCard key={rec.game_id} record={rec} mode="card" />
          ))}
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* LAYOUT A — Structured Dossier (Hero + Tabs + 2 Columnas Asimétricas)       */
/* -------------------------------------------------------------------------- */

export function LayoutStructuredDossier({
  profile,
  initialRecordsMode = "card",
  initialTab = "overview",
  scanlinesOnCover = false,
}: ProfileLayoutProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const state = useProfileSandboxState(profile, initialRecordsMode, initialTab);
  const badges = React.useMemo(() => computeArcadeBadges(profile), [profile]);
  const socialLinks = React.useMemo(
    () => resolveSocialLinks(profile.social_links),
    [profile.social_links]
  );
  const activity = React.useMemo(
    () =>
      profile.is_private
        ? []
        : buildActivityFromProfile(profile.high_scores, profile.recent_matches),
    [profile.is_private, profile.high_scores, profile.recent_matches]
  );

  const tabs = [
    { key: "overview" as const, label: isEn ? "Overview" : "Resumen" },
    {
      key: "records" as const,
      label: isEn ? "Records" : "Récords",
      count: profile.high_scores.length,
    },
    ...(!profile.is_private
      ? [
          {
            key: "activity" as const,
            label: isEn ? "Activity" : "Actividad",
            count: activity.length,
          },
        ]
      : []),
    {
      key: "social" as const,
      label: isEn ? "Social" : "Red Social",
      count: state.followersCount,
    },
  ];

  return (
    <ProfilePageShell username={profile.username}>
      {/* Hero unificado estilo StructuredRomCard */}
      <section className="border border-charcoal bg-carbon rounded-none">
        <ProfileCoverBanner
          bannerUrl={profile.banner_url}
          username={profile.username}
          scanlines={scanlinesOnCover}
        />
        <ProfileIdentityHeader
          username={profile.username}
          avatarSeed={profile.avatar_seed}
          countryCode={profile.country_code}
          bio={profile.bio}
          globalPoints={profile.global_points}
          globalRank={profile.global_rank}
          isSupporter={profile.is_supporter}
          isPrivate={profile.is_private}
          isFollowing={state.isFollowing}
          onToggleFollow={state.handleToggleFollow}
          onShare={state.handleShare}
          copied={state.copied}
        />
        <ProfileStatsGrid
          followersCount={state.followersCount}
          followingCount={profile.following_count}
          totalPlaySeconds={profile.total_play_seconds}
          totalPlays={profile.total_plays}
          total1cc={profile.total_1cc}
          podiums={profile.podiums}
          verifiedReplays={profile.verified_replays}
          netplayMatches={profile.netplay_matches}
          isPrivate={profile.is_private}
          onSelectFollowers={() => state.handleSelectSocial("followers")}
          onSelectFollowing={() => state.handleSelectSocial("following")}
          activeSocialView={state.activeTab === "social" ? state.socialKind : null}
        />
        {profile.is_private && <ProfilePrivateNotice />}
      </section>

      {/* Tabs flush */}
      <ProfileTabsBar
        tabs={tabs}
        activeTab={state.activeTab}
        onChange={state.setActiveTab}
        right={
          state.activeTab === "overview" || state.activeTab === "records" ? (
            <RecordsModeToggle
              mode={state.recordsMode}
              onChange={state.setRecordsMode}
            />
          ) : undefined
        }
      />

      {/* Contenido por tab */}
      {state.activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            <RecordsSection
              records={profile.high_scores.slice(0, 4)}
              mode={state.recordsMode}
              isEn={isEn}
              gridColsClass="grid-cols-1 sm:grid-cols-2"
            />

            {!profile.is_private && (
              <section className="border border-charcoal bg-carbon rounded-none">
                <ProfileSectionHeader
                  title={isEn ? "RECENT ACTIVITY" : "ACTIVIDAD RECIENTE"}
                  count={activity.length}
                  icon={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
                />
                {activity.length === 0 ? (
                  <div className="p-5 font-mono text-xs text-muted-gray bg-obsidian/50">
                    {isEn ? "No recent activity." : "Sin actividad reciente."}
                  </div>
                ) : (
                  <div className="divide-y divide-charcoal">
                    {activity.slice(0, 5).map((item) => (
                      <ProfileActivityRow key={item.id} item={item} />
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-6">
            {!profile.is_private && socialLinks.length > 0 && (
              <section className="border border-charcoal bg-carbon rounded-none">
                <ProfileSectionHeader
                  title={isEn ? "LINKS" : "REDES Y ENLACES"}
                  icon={<Globe className="h-3.5 w-3.5" aria-hidden="true" />}
                />
                <ProfileSocialLinksRow links={socialLinks} orientation="grid" />
              </section>
            )}

            <section className="border border-charcoal bg-carbon rounded-none">
              <ProfileSectionHeader
                title={isEn ? "BADGES" : "INSIGNIAS"}
                count={badges.length}
                icon={<Award className="h-3.5 w-3.5" aria-hidden="true" />}
              />
              <ProfileBadgesMatrix badges={badges} columns={2} />
            </section>

            <section className="border border-charcoal bg-carbon rounded-none">
              <ProfileSectionHeader
                title={isEn ? "FOLLOWERS" : "SEGUIDORES"}
                count={state.followersCount}
                icon={<Users className="h-3.5 w-3.5" aria-hidden="true" />}
                right={
                  <button
                    type="button"
                    onClick={() => state.handleSelectSocial("followers")}
                    className="px-3 py-2 border-l border-charcoal bg-pure-black hover:bg-graphite font-mono text-[10px] font-bold uppercase text-silver-gray hover:text-pure-white cursor-pointer transition-colors"
                  >
                    {isEn ? "View all" : "Ver todos"}
                  </button>
                }
              />
              <div className="divide-y divide-charcoal">
                {mockFollowersList.slice(0, 3).map((u) => (
                  <ProfileSocialUserRow
                    key={u.user_id}
                    user={u}
                    onToggleFollow={state.handleToggleConnectionFollow}
                  />
                ))}
              </div>
            </section>
          </aside>
        </div>
      )}

      {state.activeTab === "records" && (
        <RecordsSection
          records={profile.high_scores}
          mode={state.recordsMode}
          isEn={isEn}
          gridColsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        />
      )}

      {state.activeTab === "activity" && !profile.is_private && (
        <section className="border border-charcoal bg-carbon rounded-none">
          <ProfileSectionHeader
            title={isEn ? "ACTIVITY TIMELINE" : "ACTIVIDAD COMPLETA"}
            count={activity.length}
            icon={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
          />
          <div className="divide-y divide-charcoal">
            {activity.map((item) => (
              <ProfileActivityRow key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {state.activeTab === "social" && (
        <SocialListPanel
          socialKind={state.socialKind}
          onChangeKind={state.setSocialKind}
          followersCount={state.followersCount}
          followingCount={profile.following_count}
          list={state.socialList}
          onToggleFollow={state.handleToggleConnectionFollow}
          isEn={isEn}
        />
      )}
    </ProfilePageShell>
  );
}

/* -------------------------------------------------------------------------- */
/* LAYOUT B — Social Feed First (Rail Izquierdo + Timeline Derecho)           */
/* -------------------------------------------------------------------------- */

export function LayoutSocialFeedFirst({
  profile,
  initialRecordsMode = "card",
  scanlinesOnCover = false,
}: ProfileLayoutProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const state = useProfileSandboxState(profile, initialRecordsMode, "overview");
  const badges = React.useMemo(() => computeArcadeBadges(profile), [profile]);
  const socialLinks = React.useMemo(
    () => resolveSocialLinks(profile.social_links),
    [profile.social_links]
  );
  const activity = React.useMemo(
    () =>
      profile.is_private
        ? []
        : buildActivityFromProfile(profile.high_scores, profile.recent_matches),
    [profile.is_private, profile.high_scores, profile.recent_matches]
  );

  return (
    <ProfilePageShell username={profile.username}>
      {/* Portada panorámica + Identidad compacta */}
      <section className="border border-charcoal bg-carbon rounded-none">
        <ProfileCoverBanner
          bannerUrl={profile.banner_url}
          username={profile.username}
          heightClassName="h-32 sm:h-40 lg:h-44"
          scanlines={scanlinesOnCover}
        />
        <ProfileIdentityHeader
          username={profile.username}
          avatarSeed={profile.avatar_seed}
          countryCode={profile.country_code}
          bio={profile.bio}
          globalPoints={profile.global_points}
          globalRank={profile.global_rank}
          isSupporter={profile.is_supporter}
          isPrivate={profile.is_private}
          isFollowing={state.isFollowing}
          onToggleFollow={state.handleToggleFollow}
          onShare={state.handleShare}
          copied={state.copied}
        />
        {profile.is_private && <ProfilePrivateNotice />}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Rail izquierdo social + stats */}
        <aside className="lg:col-span-4 space-y-6">
          <section className="border border-charcoal bg-carbon rounded-none">
            <ProfileSectionHeader
              title={isEn ? "PLAYER STATS" : "ESTADÍSTICAS"}
            />
            <ProfileStatsGrid
              followersCount={state.followersCount}
              followingCount={profile.following_count}
              totalPlaySeconds={profile.total_play_seconds}
              totalPlays={profile.total_plays}
              total1cc={profile.total_1cc}
              podiums={profile.podiums}
              verifiedReplays={profile.verified_replays}
              netplayMatches={profile.netplay_matches}
              isPrivate={profile.is_private}
              compact
            />
          </section>

          {!profile.is_private && socialLinks.length > 0 && (
            <section className="border border-charcoal bg-carbon rounded-none">
              <ProfileSectionHeader
                title={isEn ? "SOCIAL LINKS" : "ENLACES"}
                icon={<Globe className="h-3.5 w-3.5" aria-hidden="true" />}
              />
              <ProfileSocialLinksRow links={socialLinks} orientation="grid" />
            </section>
          )}

          <section className="border border-charcoal bg-carbon rounded-none">
            <ProfileSectionHeader
              title={isEn ? "BADGES" : "INSIGNIAS"}
              count={badges.length}
              icon={<Award className="h-3.5 w-3.5" aria-hidden="true" />}
            />
            <ProfileBadgesMatrix badges={badges} columns={2} />
          </section>

          <SocialListPanel
            socialKind={state.socialKind}
            onChangeKind={state.setSocialKind}
            followersCount={state.followersCount}
            followingCount={profile.following_count}
            list={state.socialList.slice(0, 4)}
            onToggleFollow={state.handleToggleConnectionFollow}
            isEn={isEn}
          />
        </aside>

        {/* Columna derecha: Timeline social + récords */}
        <div className="lg:col-span-8 space-y-6">
          {!profile.is_private && (
            <section className="border border-charcoal bg-carbon rounded-none">
              <ProfileSectionHeader
                title={isEn ? "ACTIVITY STREAM" : "FEED DE ACTIVIDAD"}
                count={activity.length}
                icon={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
              />
              {activity.length === 0 ? (
                <div className="p-5 font-mono text-xs text-muted-gray bg-obsidian/50">
                  {isEn ? "No activity yet." : "Sin actividad registrada."}
                </div>
              ) : (
                <div className="divide-y divide-charcoal">
                  {activity.slice(0, 6).map((item) => (
                    <ProfileActivityRow key={item.id} item={item} />
                  ))}
                </div>
              )}
            </section>
          )}

          <RecordsSection
            records={profile.high_scores}
            mode={state.recordsMode}
            onChangeMode={state.setRecordsMode}
            isEn={isEn}
            gridColsClass="grid-cols-1 sm:grid-cols-2"
          />
        </div>
      </div>
    </ProfilePageShell>
  );
}

/* -------------------------------------------------------------------------- */
/* LAYOUT C — Unified Blueprint Grid (Un solo marco flush sin gaps)           */
/* -------------------------------------------------------------------------- */

export function LayoutUnifiedBlueprint({
  profile,
  initialRecordsMode = "row",
  scanlinesOnCover = false,
}: ProfileLayoutProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const state = useProfileSandboxState(profile, initialRecordsMode, "overview");
  const badges = React.useMemo(() => computeArcadeBadges(profile), [profile]);
  const socialLinks = React.useMemo(
    () => resolveSocialLinks(profile.social_links),
    [profile.social_links]
  );

  return (
    <ProfilePageShell username={profile.username}>
      {/* Marco único hairline: cero gaps entre bloques */}
      <div className="border border-charcoal bg-carbon divide-y divide-charcoal rounded-none">
        <ProfileCoverBanner
          bannerUrl={profile.banner_url}
          username={profile.username}
          heightClassName="h-36 sm:h-48"
          scanlines={scanlinesOnCover}
        />

        <ProfileIdentityHeader
          username={profile.username}
          avatarSeed={profile.avatar_seed}
          countryCode={profile.country_code}
          bio={profile.bio}
          globalPoints={profile.global_points}
          globalRank={profile.global_rank}
          isSupporter={profile.is_supporter}
          isPrivate={profile.is_private}
          isFollowing={state.isFollowing}
          onToggleFollow={state.handleToggleFollow}
          onShare={state.handleShare}
          copied={state.copied}
        />

        <ProfileStatsGrid
          followersCount={state.followersCount}
          followingCount={profile.following_count}
          totalPlaySeconds={profile.total_play_seconds}
          totalPlays={profile.total_plays}
          total1cc={profile.total_1cc}
          podiums={profile.podiums}
          verifiedReplays={profile.verified_replays}
          netplayMatches={profile.netplay_matches}
          isPrivate={profile.is_private}
        />

        {!profile.is_private && socialLinks.length > 0 && (
          <ProfileSocialLinksRow links={socialLinks} orientation="row" />
        )}

        {profile.is_private && <ProfilePrivateNotice />}

        {/* Insignias en franja horizontal única */}
        <div>
          <ProfileSectionHeader
            title={isEn ? "BADGES" : "INSIGNIAS"}
            count={badges.length}
            icon={<Award className="h-3.5 w-3.5" aria-hidden="true" />}
          />
          <ProfileBadgesMatrix badges={badges} columns={6} />
        </div>

        {/* Récords */}
        <RecordsSection
          records={profile.high_scores}
          mode={state.recordsMode}
          onChangeMode={state.setRecordsMode}
          isEn={isEn}
          gridColsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          flushContainer={false}
        />

        {/* Split inferior flush: Actividad | Red Social */}
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-charcoal">
          <div>
            <ProfileSectionHeader
              title={isEn ? "RECENT MATCHES" : "HISTORIAL RECIENTE"}
              count={profile.recent_matches.length}
              icon={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
            />
            {profile.is_private || profile.recent_matches.length === 0 ? (
              <div className="p-4 font-mono text-xs text-muted-gray bg-obsidian/50">
                {profile.is_private
                  ? isEn
                    ? "Hidden on private profile."
                    : "Oculto en perfil privado."
                  : isEn
                    ? "No matches yet."
                    : "Sin partidas recientes."}
              </div>
            ) : (
              <div className="divide-y divide-charcoal">
                {buildActivityFromProfile([], profile.recent_matches).map((item) => (
                  <ProfileActivityRow key={item.id} item={item} />
                ))}
              </div>
            )}
          </div>

          <div>
            <ProfileSectionHeader
              title={isEn ? "FOLLOWERS" : "SEGUIDORES"}
              count={state.followersCount}
              icon={<Users className="h-3.5 w-3.5" aria-hidden="true" />}
            />
            <div className="divide-y divide-charcoal">
              {mockFollowersList.map((u) => (
                <ProfileSocialUserRow
                  key={u.user_id}
                  user={u}
                  onToggleFollow={state.handleToggleConnectionFollow}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </ProfilePageShell>
  );
}
