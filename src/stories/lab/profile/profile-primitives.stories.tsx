import * as React from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Award, Globe, Trophy, Users } from "lucide-react";
import {
  computeArcadeBadges,
  resolveSocialLinks,
} from "@/lib/arcade-profile";
import {
  mockFollowersList,
  mockLegendProfile,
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

const meta: Meta = {
  title: "Laboratorio/Perfil Público/Primitivos",
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
};

export default meta;
type Story = StoryObj;

const legendBadges = computeArcadeBadges(mockLegendProfile);
const legendLinks = resolveSocialLinks(mockLegendProfile.social_links);
const legendActivity = buildActivityFromProfile(
  mockLegendProfile.high_scores,
  mockLegendProfile.recent_matches
);

export const CoverBanner: Story = {
  render: () => (
    <div className="space-y-6 max-w-5xl">
      <div className="space-y-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-amber">
          Con enlace de imagen real (limpia)
        </span>
        <div className="border border-charcoal">
          <ProfileCoverBanner
            bannerUrl={mockLegendProfile.banner_url}
            username={mockLegendProfile.username}
          />
        </div>
      </div>

      <div className="space-y-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-magenta">
          Con scanlines sutiles
        </span>
        <div className="border border-charcoal">
          <ProfileCoverBanner
            bannerUrl="/images/games/aliens/ingame.webp"
            username={mockLegendProfile.username}
            scanlines
          />
        </div>
      </div>

      <div className="space-y-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-gray">
          Fallback sin enlace (retícula hairline)
        </span>
        <div className="border border-charcoal">
          <ProfileCoverBanner bannerUrl={null} username="nuevo_player" />
        </div>
      </div>

      <div className="space-y-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-gray">
          Fallback con enlace roto (onError)
        </span>
        <div className="border border-charcoal">
          <ProfileCoverBanner
            bannerUrl="https://invalid.example.invalid/missing-banner.webp"
            username="error_demo"
          />
        </div>
      </div>
    </div>
  ),
};

export const IdentityHeader: Story = {
  render: function IdentityDemo() {
    const [following, setFollowing] = React.useState(false);
    const [copied, setCopied] = React.useState(false);

    return (
      <div className="max-w-5xl border border-charcoal bg-carbon">
        <ProfileCoverBanner
          bannerUrl={mockLegendProfile.banner_url}
          username={mockLegendProfile.username}
        />
        <ProfileIdentityHeader
          username={mockLegendProfile.username}
          avatarSeed={mockLegendProfile.avatar_seed}
          countryCode={mockLegendProfile.country_code}
          bio={mockLegendProfile.bio}
          globalPoints={mockLegendProfile.global_points}
          globalRank={mockLegendProfile.global_rank}
          isSupporter={mockLegendProfile.is_supporter}
          isFollowing={following}
          copied={copied}
          onToggleFollow={() => setFollowing((v) => !v)}
          onShare={() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        />
      </div>
    );
  },
};

export const StatsGrid: Story = {
  render: () => (
    <div className="space-y-6 max-w-5xl">
      <div className="space-y-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-silver-gray">
          Perfil público (8 celdas flush)
        </span>
        <div className="border border-charcoal">
          <ProfileStatsGrid
            followersCount={mockLegendProfile.followers_count}
            followingCount={mockLegendProfile.following_count}
            totalPlaySeconds={mockLegendProfile.total_play_seconds}
            totalPlays={mockLegendProfile.total_plays}
            total1cc={mockLegendProfile.total_1cc}
            podiums={mockLegendProfile.podiums}
            verifiedReplays={mockLegendProfile.verified_replays}
            netplayMatches={mockLegendProfile.netplay_matches}
            activeSocialView="followers"
          />
        </div>
      </div>

      <div className="space-y-2 max-w-sm">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-silver-gray">
          Modo compacto (rail lateral)
        </span>
        <div className="border border-charcoal">
          <ProfileStatsGrid
            followersCount={mockLegendProfile.followers_count}
            followingCount={mockLegendProfile.following_count}
            totalPlaySeconds={mockLegendProfile.total_play_seconds}
            totalPlays={mockLegendProfile.total_plays}
            total1cc={mockLegendProfile.total_1cc}
            podiums={mockLegendProfile.podiums}
            verifiedReplays={mockLegendProfile.verified_replays}
            netplayMatches={mockLegendProfile.netplay_matches}
            compact
          />
        </div>
      </div>
    </div>
  ),
};

export const SocialLinks: Story = {
  render: () => (
    <div className="space-y-6 max-w-5xl">
      <div className="border border-charcoal">
        <ProfileSectionHeader
          title="ENLACES (FILA)"
          icon={<Globe className="h-3.5 w-3.5" />}
        />
        <ProfileSocialLinksRow links={legendLinks} orientation="row" />
      </div>

      <div className="max-w-md border border-charcoal">
        <ProfileSectionHeader
          title="ENLACES (GRID 2 COLS)"
          icon={<Globe className="h-3.5 w-3.5" />}
        />
        <ProfileSocialLinksRow links={legendLinks} orientation="grid" />
      </div>
    </div>
  ),
};

export const BadgesMatrix: Story = {
  render: () => (
    <div className="space-y-6 max-w-5xl">
      <div className="border border-charcoal">
        <ProfileSectionHeader
          title="INSIGNIAS (6 COLUMNAS)"
          count={legendBadges.length}
          icon={<Award className="h-3.5 w-3.5" />}
        />
        <ProfileBadgesMatrix badges={legendBadges} columns={6} />
      </div>

      <div className="max-w-sm border border-charcoal">
        <ProfileSectionHeader
          title="INSIGNIAS (RAIL 2 COLS)"
          count={legendBadges.length}
          icon={<Award className="h-3.5 w-3.5" />}
        />
        <ProfileBadgesMatrix badges={legendBadges} columns={2} />
      </div>
    </div>
  ),
};

export const TabsBar: Story = {
  render: function TabsDemo() {
    const [tab, setTab] = React.useState<ProfileTabKey>("overview");
    return (
      <div className="max-w-4xl">
        <ProfileTabsBar
          activeTab={tab}
          onChange={setTab}
          tabs={[
            { key: "overview", label: "Resumen" },
            { key: "records", label: "Récords", count: 6 },
            { key: "activity", label: "Actividad", count: 11 },
            { key: "social", label: "Red Social", count: 184 },
          ]}
        />
      </div>
    );
  },
};

export const RecordCardModes: Story = {
  render: () => (
    <div className="space-y-8 max-w-5xl">
      <section className="space-y-3">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-magenta">
          Modo card (StructuredRomCard DNA)
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {mockLegendProfile.high_scores.slice(0, 3).map((rec) => (
            <ProfileRecordCard key={rec.game_id} record={rec} mode="card" />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-pure-white">
          Modo card · Variación con avatar de usuario (sin rank en esquina superior derecha)
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {mockLegendProfile.high_scores.slice(0, 3).map((rec) => (
            <ProfileRecordCard
              key={`avatar-${rec.game_id}`}
              record={rec}
              mode="card"
              headerRightVariant="avatar"
              player={{
                username: mockLegendProfile.username,
                avatarSeed: mockLegendProfile.avatar_seed,
              }}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-amber">
          Modo row (tabla densa flush)
        </span>
        <div className="border border-charcoal divide-y divide-charcoal">
          <ProfileSectionHeader
            title="RÉCORDS 1CC"
            count={mockLegendProfile.high_scores.length}
            icon={<Trophy className="h-3.5 w-3.5" />}
          />
          {mockLegendProfile.high_scores.map((rec) => (
            <ProfileRecordCard key={rec.game_id} record={rec} mode="row" />
          ))}
        </div>
      </section>
    </div>
  ),
};

export const ActivityFeed: Story = {
  render: () => (
    <div className="max-w-3xl border border-charcoal">
      <ProfileSectionHeader
        title="ACTIVIDAD DERIVADA (RÉCORDS + PARTIDAS)"
        count={legendActivity.length}
      />
      <div className="divide-y divide-charcoal">
        {legendActivity.slice(0, 6).map((item) => (
          <ProfileActivityRow key={item.id} item={item} />
        ))}
      </div>
    </div>
  ),
};

export const SocialUserRows: Story = {
  render: function SocialRowsDemo() {
    const [list, setList] = React.useState(mockFollowersList);
    return (
      <div className="max-w-md border border-charcoal">
        <ProfileSectionHeader
          title="SEGUIDORES"
          count={list.length}
          icon={<Users className="h-3.5 w-3.5" />}
        />
        <div className="divide-y divide-charcoal">
          {list.map((u) => (
            <ProfileSocialUserRow
              key={u.user_id}
              user={u}
              onToggleFollow={(id) =>
                setList((prev) =>
                  prev.map((row) =>
                    row.user_id === id
                      ? { ...row, is_following: !row.is_following }
                      : row
                  )
                )
              }
            />
          ))}
        </div>
      </div>
    );
  },
};

export const PrivateNotice: Story = {
  render: () => (
    <div className="max-w-xl border border-charcoal border-t-0">
      <ProfilePrivateNotice />
    </div>
  ),
};
