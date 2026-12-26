"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Coins,
  Crown,
  Dices,
  HardDrive,
  History,
  Loader2,
  Lock,
  Palette,
  Save,
  Target,
  Trash2,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { MyScoresTab } from "@/components/profile/my-scores-tab";
import { MyHistoryTab } from "@/components/profile/my-history-tab";
import { MyPointsTab } from "@/components/profile/my-points-tab";
import { MyMissionsTab } from "@/components/profile/my-missions-tab";
import { MyCosmeticsTab } from "@/components/profile/my-cosmetics-tab";
import { FriendsOnlinePanel } from "@/components/social/friends-online-panel";
import { StreakBadge } from "@/components/ui/streak-badge";
import { MyMedalsStrip, type MyMedalSummaryItem } from "@/components/profile/my-medals-strip";
import { isStreakSafeThisWeek } from "@/lib/streaks";
import {
  buildProfileAccentBorderStyle,
  buildProfileAccentTintStyle,
  resolveAvatarFrameClasses,
  resolveBannerVisual,
  resolveProfileAccent,
} from "@/lib/cosmetics-styles";

const SupporterTab = dynamic(
  () =>
    import("@/components/profile/supporter-tab").then((m) => m.SupporterTab),
  { ssr: false }
);

const ReplayPlayerModal = dynamic(
  () =>
    import("@/components/replay-player-modal").then(
      (m) => m.ReplayPlayerModal
    ),
  { ssr: false }
);
import { useAuth } from "@/components/auth/auth-context";
import { useTranslation } from "@/components/i18n/locale-context";
import { getCommonCountries, CountryFlag } from "@/components/country-flag";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { trackCacheCleanup, trackModal, trackSocialAction } from "@/lib/analytics";
import { sanitizeSocialLinks, type SocialLinks } from "@/lib/arcade-profile";
import { localizePath } from "@/i18n/routing";
import type { LatestReplayItem } from "@/lib/arcade-stats";
import {
  enrichHighScores,
  enrichMatchHistory,
  fetchGamesMapByIds,
  type EnrichedHighScore,
  type EnrichedMatch,
  type RawMyHighScoreRow,
  type RawMyMatchRow,
} from "@/lib/profile-data";
import { isValidUsername } from "@/lib/auth-utils";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import { clearRomCache, getRomCacheUsage } from "@/lib/ipfs-loader";
import {
  countClaimableMissions,
  getActiveDailyMissions,
  getActiveWeeklyMissions,
} from "@/lib/missions";
import { getIsoWeekKey } from "@/lib/streaks";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";

interface FollowUserRow {
  user_id: string;
  username: string;
  avatar_seed: string | null;
  country_code: string | null;
}

const HISTORY_PAGE_SIZE = 25;

export function MyProfileView() {
  const { locale, t } = useTranslation();
  const { user, session, profile, isLoading, openAuthModal, refreshProfile, signOut } =
    useAuth();

  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get("tab");
  const validTabParam =
    initialTabParam === "scores" ||
    initialTabParam === "history" ||
    initialTabParam === "social" ||
    initialTabParam === "points" ||
    initialTabParam === "missions" ||
    initialTabParam === "cosmetics" ||
    initialTabParam === "supporter"
      ? initialTabParam
      : null;
  const [tab, setTab] = React.useState<
    "profile" | "scores" | "history" | "social" | "points" | "missions" | "cosmetics" | "supporter"
  >(validTabParam ?? "profile");
  const [prevTabParam, setPrevTabParam] = React.useState<string | null>(validTabParam);

  if (validTabParam !== prevTabParam) {
    setPrevTabParam(validTabParam);
    if (validTabParam) {
      setTab(validTabParam);
    }
  }

  const [draft, setDraft] = React.useState<{
    username?: string;
    bio?: string;
    avatarSeed?: string;
    countryCode?: string;
    isPrivate?: boolean;
    socialLinks?: SocialLinks;
  }>({});
  const username = draft.username ?? profile?.username ?? "";
  const bio = draft.bio ?? profile?.bio ?? "";
  const avatarSeed =
    draft.avatarSeed ?? profile?.avatar_seed ?? profile?.username ?? "balddog";
  const countryCode = draft.countryCode ?? profile?.country_code ?? "";
  const isPrivate = draft.isPrivate ?? Boolean(profile?.is_private);
  const socialLinks = draft.socialLinks ?? profile?.social_links ?? {};
  const [saving, setSaving] = React.useState(false);
  const [saveMsg, setSaveMsg] = React.useState<string | null>(null);
  const [saveErr, setSaveErr] = React.useState<string | null>(null);

  const [scores, setScores] = React.useState<EnrichedHighScore[]>([]);
  const [scoresLoading, setScoresLoading] = React.useState(false);
  const [scoresError, setScoresError] = React.useState<string | null>(null);
  const [activeReplay, setActiveReplay] = React.useState<LatestReplayItem | null>(null);

  const [matches, setMatches] = React.useState<EnrichedMatch[]>([]);
  const [historyLoading, setHistoryLoading] = React.useState(false);
  const [historyLoadingMore, setHistoryLoadingMore] = React.useState(false);
  const [historyHasMore, setHistoryHasMore] = React.useState(false);
  const [historyError, setHistoryError] = React.useState<string | null>(null);

  const [followers, setFollowers] = React.useState<FollowUserRow[]>([]);
  const [following, setFollowing] = React.useState<FollowUserRow[]>([]);
  const [socialLoading, setSocialLoading] = React.useState(false);
  const [socialError, setSocialError] = React.useState<string | null>(null);
  const [headerStreak, setHeaderStreak] = React.useState<{
    current_weeks: number;
    freeze_tokens: number;
    last_active_iso_week: string | null;
  } | null>(null);
  const [headerMedals, setHeaderMedals] = React.useState<MyMedalSummaryItem[]>([]);
  const [equippedCosmetics, setEquippedCosmetics] = React.useState<
    Array<{
      cosmetic_id: string;
      slot: string;
      label_es: string;
      label_en: string;
      css_token: string | null;
    }>
  >([]);

  const userId = user?.id;
  const loadEquippedCosmetics = React.useCallback(async () => {
    if (!userId) {
      setEquippedCosmetics([]);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("user_cosmetics")
      .select("cosmetic_id, cosmetics_catalog(slot, label_es, label_en, css_token)")
      .eq("user_id", userId)
      .eq("equipped", true);
    if (!error && Array.isArray(data)) {
      const mapped = data
        .map((row) => {
          const cat = row.cosmetics_catalog as unknown as {
            slot?: string;
            label_es?: string;
            label_en?: string;
            css_token?: string | null;
          } | null;
          if (!cat?.slot) return null;
          return {
            cosmetic_id: String(row.cosmetic_id),
            slot: String(cat.slot),
            label_es: String(cat.label_es ?? ""),
            label_en: String(cat.label_en ?? ""),
            css_token: cat.css_token ? String(cat.css_token) : null,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));
      setEquippedCosmetics(mapped);
    }
  }, [userId]);

  React.useEffect(() => {
    void Promise.resolve().then(() => loadEquippedCosmetics());
  }, [loadEquippedCosmetics]);

  React.useEffect(() => {
    if (!user?.id) return;
    let active = true;
    const supabase = getSupabaseBrowserClient();
    supabase
      .from("user_streaks")
      .select("current_weeks, freeze_tokens, last_active_iso_week")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(
        ({ data }) => {
          if (active && data) {
            setHeaderStreak({
              current_weeks: Number(data.current_weeks ?? 0),
              freeze_tokens: Number(data.freeze_tokens ?? 0),
              last_active_iso_week: data.last_active_iso_week ?? null,
            });
          }
        },
        () => undefined
      );
    return () => {
      active = false;
    };
  }, [user?.id]);

  const profileUsername = profile?.username;
  React.useEffect(() => {
    if (!profileUsername) return;
    let active = true;
    const supabase = getSupabaseBrowserClient();
    supabase
      .rpc("get_public_profile_extras", { p_username: profileUsername })
      .then(
        ({ data }) => {
          if (!active || !data || typeof data !== "object") return;
          const extras = data as {
            clan?: { tag?: string } | null;
            gotw_medals?: Array<{ medal_id: string }>;
            bounties_won?: number;
          };
          const list: MyMedalSummaryItem[] = [];
          if (extras.clan?.tag) {
            list.push({ id: "clan", label: `[${extras.clan.tag}]`, tone: "cyan" });
          }
          const gold = (extras.gotw_medals ?? []).filter((m) => m.medal_id === "gotw_gold").length;
          if (gold > 0) list.push({ id: "gotw_gold", label: `GOTW Oro ×${gold}`, tone: "amber" });
          const silver = (extras.gotw_medals ?? []).filter((m) => m.medal_id === "gotw_silver").length;
          if (silver > 0) list.push({ id: "gotw_silver", label: `GOTW Plata ×${silver}` });
          const bronze = (extras.gotw_medals ?? []).filter((m) => m.medal_id === "gotw_bronze").length;
          if (bronze > 0) list.push({ id: "gotw_bronze", label: `GOTW Bronce ×${bronze}`, tone: "emerald" });
          const bounties = Number(extras.bounties_won ?? 0);
          if (bounties > 0) list.push({ id: "bounty_hunter", label: `Bounties ×${bounties}`, tone: "magenta" });
          setHeaderMedals(list);
        },
        () => undefined
      );
    return () => {
      active = false;
    };
  }, [profileUsername]);
  const [claimableMissionsCount, setClaimableMissionsCount] = React.useState(0);

  const [cacheUsage, setCacheUsage] = React.useState<{
    totalBytes: number;
    count: number;
  }>({ totalBytes: 0, count: 0 });
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => {
    void getRomCacheUsage().then(setCacheUsage);
  }, []);

  React.useEffect(() => {
    const userId = user?.id;
    if (!userId) return;
    let active = true;
    const utcDate = new Date().toISOString().slice(0, 10);
    const isoWeek = getIsoWeekKey();
    const daily = getActiveDailyMissions(utcDate);
    const weekly = getActiveWeeklyMissions(isoWeek);

    async function checkClaimableMissions() {
      try {
        const supabase = getSupabaseBrowserClient();
        const [claimsRes, progRes] = await Promise.all([
          supabase
            .from("user_mission_claims")
            .select("mission_key, period_key")
            .eq("user_id", userId)
            .in("period_key", [utcDate, isoWeek]),
          supabase.rpc("get_my_mission_progress", {
            p_utc_date: utcDate,
            p_iso_week: isoWeek,
          }),
        ]);
        if (!active || claimsRes.error || progRes.error) return;
        const progressMap =
          progRes.data && typeof progRes.data === "object"
            ? (progRes.data as Record<string, number>)
            : {};
        const claimedKeys = Array.isArray(claimsRes.data)
          ? new Set(claimsRes.data.map((r) => `${r.mission_key}:${r.period_key}`))
          : new Set<string>();
        setClaimableMissionsCount(
          countClaimableMissions(daily, weekly, utcDate, isoWeek, progressMap, claimedKeys)
        );
      } catch (err) {
        recordNonFatal(err, { area: "profile", action: "check_claimable_missions" });
      }
    }

    void checkClaimableMissions();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const loadScores = React.useCallback(async () => {
    if (!user) return;
    const supabase = getSupabaseBrowserClient();
    setScoresLoading(true);
    setScoresError(null);
    try {
      const { data, error } = await supabase.rpc("get_my_high_scores");
      if (error) throw error;
      const rows = Array.isArray(data) ? (data as RawMyHighScoreRow[]) : [];
      const gamesMap = await fetchGamesMapByIds(
        supabase,
        rows.map((r) => r.game_id)
      );
      setScores(enrichHighScores(rows, gamesMap));
    } catch (err) {
      recordNonFatal(err, { area: "profile", action: "load_my_high_scores" });
      setScoresError(
        err instanceof Error ? err.message : t.profile.scoresLoadErr
      );
    } finally {
      setScoresLoading(false);
    }
  }, [user, t.profile.scoresLoadErr]);

  const loadHistory = React.useCallback(
    async (offset: number, append: boolean) => {
      if (!user) return;
      const supabase = getSupabaseBrowserClient();
      if (append) {
        setHistoryLoadingMore(true);
      } else {
        setHistoryLoading(true);
        setHistoryError(null);
      }
      try {
        const { data, error } = await supabase.rpc("get_my_match_history", {
          p_limit: HISTORY_PAGE_SIZE,
          p_offset: offset,
        });
        if (error) throw error;
        const rows = Array.isArray(data) ? (data as RawMyMatchRow[]) : [];
        const gamesMap = await fetchGamesMapByIds(
          supabase,
          rows.map((r) => r.game_id)
        );
        const enriched = enrichMatchHistory(rows, gamesMap);
        setHistoryHasMore(rows.length === HISTORY_PAGE_SIZE);
        setMatches((prev) => (append ? [...prev, ...enriched] : enriched));
      } catch (err) {
        recordNonFatal(err, { area: "profile", action: "load_my_match_history" });
        if (!append) {
          setHistoryError(
            err instanceof Error ? err.message : "No se pudo cargar el historial."
          );
        }
      } finally {
        setHistoryLoading(false);
        setHistoryLoadingMore(false);
      }
    },
    [user]
  );

  React.useEffect(() => {
    if (!user) return;
    const supabase = getSupabaseBrowserClient();
    if (tab === "scores") {
      void Promise.resolve().then(() => loadScores());
    } else if (tab === "history") {
      void Promise.resolve().then(() => loadHistory(0, false));
    } else if (tab === "social") {
      void Promise.resolve()
        .then(() => {
          setSocialLoading(true);
          setSocialError(null);
          return Promise.all([
            supabase.rpc("get_follow_list", { p_user_id: user.id, p_kind: "followers" }),
            supabase.rpc("get_follow_list", { p_user_id: user.id, p_kind: "following" }),
          ]);
        })
        .then(([f1, f2]) => {
          if (f1.error) {
            recordNonFatal(f1.error, { area: "profile", action: "load_followers" });
          }
          if (f2.error) {
            recordNonFatal(f2.error, { area: "profile", action: "load_following" });
          }
          if (f1.error || f2.error) {
            setSocialError(
              f1.error?.message || f2.error?.message || "No se pudo cargar la lista de seguidores."
            );
          }
          if (Array.isArray(f1.data)) setFollowers(f1.data as FollowUserRow[]);
          if (Array.isArray(f2.data)) setFollowing(f2.data as FollowUserRow[]);
        })
        .catch((err) => {
          recordNonFatal(err, { area: "profile", action: "load_follow_list" });
          setSocialError("No se pudo cargar la lista de seguidores.");
        })
        .finally(() => {
          setSocialLoading(false);
        });
    }
  }, [tab, user, loadScores, loadHistory]);

  if (isLoading) {
    return (
      <div className="py-16 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-arcade-magenta" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-carbon border border-charcoal p-8 text-center space-y-4">
        <h2 className="font-display text-lg font-bold uppercase">
          {t.profile.gateTitle}
        </h2>
        <p className="text-xs font-mono text-silver-gray max-w-md mx-auto">
          {t.profile.gateDescription}
        </p>
        <button
          type="button"
          onClick={() => openAuthModal("login", "profile_gate")}
          className="bg-pure-white text-pure-black px-5 py-2.5 text-xs font-display font-bold uppercase tracking-wider"
        >
          {t.navbar.login}
        </button>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveErr(null);
    setSaveMsg(null);

    if (!isValidUsername(username)) {
      setSaveErr(t.profile.invalidUsernameErr);
      return;
    }

    setSaving(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const cleanSocialLinks = sanitizeSocialLinks(socialLinks);
      const { error } = await supabase.rpc("update_my_profile", {
        p_username: username.trim(),
        p_bio: bio.trim() || null,
        p_avatar_seed: avatarSeed.trim() || username.trim(),
        p_country_code: countryCode || null,
        p_is_private: isPrivate,
        p_social_links: cleanSocialLinks,
      });
      if (error) throw error;
      addBreadcrumb(
        "profile",
        `update_my_profile (private=${String(isPrivate)}, social=${Object.keys(cleanSocialLinks).length})`
      );
      await refreshProfile();
      setSaveMsg("Perfil actualizado correctamente.");
    } catch (err) {
      recordNonFatal(err, { area: "profile", action: "update_my_profile" });
      setSaveErr(err instanceof Error ? err.message : "Error guardando perfil.");
    } finally {
      setSaving(false);
    }
  };

  const handleClearCache = async () => {
    const freed = await clearRomCache();
    trackCacheCleanup(freed);
    setCacheUsage({ totalBytes: 0, count: 0 });
  };

  const handleDeleteAccount = async () => {
    if (!session?.access_token) return;
    setDeleting(true);
    try {
      const { url, anonKey } = getSupabaseConfig();
      const res = await fetch(`${url.replace(/\/+$/, "")}/functions/v1/delete-account`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          apikey: anonKey,
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await signOut();
    } catch (err) {
      recordNonFatal(err, { area: "profile", action: "delete_account" });
      setDeleting(false);
    }
  };

  const handleRemoveFollower = async (followerId: string) => {
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.rpc("remove_follower", { p_follower_id: followerId });
      if (error) throw error;
      setFollowers((prev) => prev.filter((f) => f.user_id !== followerId));
      trackSocialAction("remove_follower", "profile");
    } catch (err) {
      recordNonFatal(err, { area: "profile", action: "remove_follower" });
    }
  };

  const handleUnfollow = async (targetId: string) => {
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.rpc("unfollow_user", { p_target_user_id: targetId });
      if (error) throw error;
      setFollowing((prev) => prev.filter((f) => f.user_id !== targetId));
      trackSocialAction("unfollow", "profile");
    } catch (err) {
      recordNonFatal(err, { area: "profile", action: "unfollow" });
    }
  };

  return (
    <div className="space-y-6">
      {(() => {
        const eqFrame = equippedCosmetics.find((c) => c.slot === "avatar_frame");
        const eqTitle = equippedCosmetics.find((c) => c.slot === "profile_title");
        const eqBanner = equippedCosmetics.find((c) => c.slot === "profile_banner");
        const eqTheme = equippedCosmetics.find((c) => c.slot === "profile_theme");
        const accentHex = resolveProfileAccent(eqTheme?.css_token);
        const bannerVisual = resolveBannerVisual(eqBanner?.cosmetic_id);
        const avatarFrameClass = resolveAvatarFrameClasses(
          eqFrame?.cosmetic_id,
          eqFrame?.css_token
        );
        const titleLabel = eqTitle
          ? locale === "en"
            ? eqTitle.label_en
            : eqTitle.label_es
          : null;

        return (
          <div
            className="relative overflow-hidden bg-carbon border border-charcoal px-4 py-3.5"
            style={
              {
                "--profile-accent": accentHex,
                ...buildProfileAccentBorderStyle(),
              } as React.CSSProperties
            }
          >
            {bannerVisual && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 ${bannerVisual.overlayClass} border-b ${bannerVisual.accentBorderClass}`}
                style={{ backgroundImage: bannerVisual.backgroundImage }}
              />
            )}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`shrink-0 ${avatarFrameClass}`}>
                  <DiceBearAvatar
                    seed={avatarSeed || username || "balddog"}
                    size={48}
                    className="block"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display text-base font-bold text-pure-white truncate">
                      @{profileUsername || username || "player"}
                    </span>
                    {titleLabel && (
                      <span
                        className="px-2 py-0.5 border font-mono text-[10px] uppercase tracking-wider text-pure-white"
                        style={{
                          ...buildProfileAccentBorderStyle(),
                          ...buildProfileAccentTintStyle(),
                        }}
                      >
                        {titleLabel}
                      </span>
                    )}
                  </div>
                  <MyMedalsStrip username={profileUsername} medals={headerMedals} locale={locale} />
                </div>
              </div>
              {headerStreak && headerStreak.current_weeks > 0 && (
                <StreakBadge
                  currentWeeks={headerStreak.current_weeks}
                  freezeTokens={headerStreak.freeze_tokens}
                  isSafeThisWeek={isStreakSafeThisWeek(headerStreak.last_active_iso_week)}
                  locale={locale}
                />
              )}
            </div>
          </div>
        );
      })()}
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-charcoal pb-3">
        {(
          [
            { id: "profile", label: t.profile.tabAccount, icon: Save },
            { id: "points", label: "Arcade Points", icon: Coins },
            { id: "missions", label: locale === "en" ? "Missions" : "Misiones", icon: Target },
            { id: "cosmetics", label: locale === "en" ? "Cosmetics" : "Cosméticos", icon: Palette },
            { id: "scores", label: t.profile.tabScores, icon: Trophy },
            { id: "history", label: t.profile.tabHistory, icon: History },
            { id: "social", label: locale === "en" ? "Followers" : "Seguidores", icon: Users },
            { id: "supporter", label: t.profile.tabSupporter, icon: Crown },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          const isSupporterTab = item.id === "supporter";
          const tabColorClasses = isSupporterTab
            ? active
              ? "bg-amber-500/20 text-amber-100 border-amber-400/80 font-bold"
              : "bg-amber-500/10 text-amber-200 border-amber-500/35 hover:bg-amber-500/15 hover:border-amber-400/60"
            : active
              ? "bg-pure-white text-pure-black border-pure-white font-bold"
              : "bg-carbon text-silver-gray border-charcoal hover:border-steel";

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative inline-flex items-center gap-2 px-3.5 py-2 text-xs font-mono uppercase border transition-colors cursor-pointer ${tabColorClasses}`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
              {item.id === "missions" && Boolean(user?.id) && claimableMissionsCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-obsidian"
                  aria-label={
                    locale === "en"
                      ? "Unclaimed missions available"
                      : "Hay misiones sin reclamar"
                  }
                />
              )}
            </button>
          );
        })}
      </div>

      {tab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-2 bg-carbon border border-charcoal p-6 space-y-4"
          >
            <div className="flex items-center gap-4">
              <DiceBearAvatar
                seed={avatarSeed || username || "balddog"}
                size={64}
                className="border border-steel"
              />
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      avatarSeed: `bd-${Math.random().toString(36).slice(2, 10)}`,
                    }))
                  }
                  className="inline-flex items-center gap-1.5 bg-obsidian border border-steel hover:border-pure-white px-3 py-1.5 text-xs font-mono text-pure-white"
                >
                  <Dices className="h-3.5 w-3.5 text-arcade-magenta" />
                  Randomizar Avatar
                </button>
                {profile?.username && (
                  <p className="text-[11px] font-mono text-muted-gray">
                    {t.profile.publicProfileLabel}{" "}
                    <Link
                      href={localizePath(`/u/${encodeURIComponent(profile.username)}`, locale)}
                      className="text-arcade-magenta underline"
                    >
                      /u/{profile.username}
                    </Link>
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[11px] font-mono uppercase text-silver-gray">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, username: e.target.value }))
                  }
                  className="w-full bg-obsidian border border-charcoal px-3 py-2 text-sm font-mono text-pure-white outline-none focus:border-steel"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-mono uppercase text-silver-gray">
                  {t.profile.countryLabel}
                </label>
                <div className="flex items-center gap-2">
                  <CountryFlag code={countryCode} />
                  <select
                    value={countryCode}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, countryCode: e.target.value }))
                    }
                    className="flex-1 bg-obsidian border border-charcoal px-3 py-2 text-sm font-mono text-pure-white outline-none focus:border-steel"
                  >
                    {getCommonCountries(locale).map((c) => (
                      <option key={c.code || "none"} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-mono uppercase text-silver-gray">
                {t.profile.bioLabel}
              </label>
              <textarea
                rows={3}
                maxLength={240}
                value={bio}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, bio: e.target.value }))
                }
                placeholder="Jugador arcade retro..."
                className="w-full bg-obsidian border border-charcoal px-3 py-2 text-sm font-mono text-pure-white outline-none focus:border-steel"
              />
            </div>

            <div className="space-y-3 border-t border-charcoal pt-4">
              <p className="text-[11px] font-mono uppercase text-silver-gray">
                Redes Sociales (Opcional)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    { key: "x", label: "X (Twitter)", placeholder: "@usuario o https://x.com/..." },
                    { key: "instagram", label: "Instagram", placeholder: "@usuario o URL" },
                    { key: "youtube", label: "YouTube", placeholder: "@canal o URL" },
                    { key: "twitch", label: "Twitch", placeholder: "usuario o URL" },
                    { key: "discord", label: "Discord", placeholder: t.profile.discordPlaceholder },
                    { key: "github", label: "GitHub", placeholder: "usuario o URL" },
                    { key: "website", label: "Sitio Web", placeholder: "https://..." },
                  ] as const
                ).map((field) => (
                  <div key={field.key} className="space-y-1">
                    <label className="block text-[10px] font-mono uppercase text-muted-gray">
                      {field.label}
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={socialLinks[field.key] ?? ""}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          socialLinks: {
                            ...(d.socialLinks ?? profile?.social_links ?? {}),
                            [field.key]: e.target.value,
                          },
                        }))
                      }
                      placeholder={field.placeholder}
                      className="w-full bg-obsidian border border-charcoal px-3 py-2 text-xs font-mono text-pure-white outline-none focus:border-steel"
                    />
                  </div>
                ))}
              </div>
            </div>

            <label className="flex items-start gap-3 bg-obsidian border border-charcoal p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, isPrivate: e.target.checked }))
                }
                className="mt-1"
              />
              <div className="space-y-0.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-pure-white">
                  <Lock className="h-3.5 w-3.5 text-arcade-magenta" />
                  {t.profile.privateProfileLabel}
                </span>
                <p className="text-[11px] font-mono text-muted-gray">
                  {t.profile.privateProfileDesc.replace("{username}", username || "tu-perfil")}
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 bg-obsidian border border-charcoal p-3 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked={(profile as { show_live_presence?: boolean } | null)?.show_live_presence !== false}
                disabled={isPrivate}
                onChange={async (e) => {
                  if (!user?.id) return;
                  const supabase = getSupabaseBrowserClient();
                  await supabase
                    .from("profiles")
                    .update({ show_live_presence: e.target.checked })
                    .eq("id", user.id);
                }}
                className="mt-1"
              />
              <div className="space-y-0.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-pure-white">
                  {locale === "en"
                    ? "Show my live status (1P / 1CC)"
                    : "Mostrar mi estado en vivo (1P / 1CC)"}
                </span>
                <p className="text-[11px] font-mono text-muted-gray">
                  {locale === "en"
                    ? "Lets friends and Arcade Pulse see what single-player game you are currently playing."
                    : "Permite que tus amigos y el Pulso del Arcade vean qué juego 1P estás jugando."}
                </p>
              </div>
            </label>

            {saveErr && <p className="text-xs font-mono text-arcade-magenta">{saveErr}</p>}
            {saveMsg && <p className="text-xs font-mono text-emerald-400">{saveMsg}</p>}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-pure-white text-pure-black hover:bg-silver-gray px-5 py-2.5 text-xs font-display font-bold uppercase tracking-wider disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {t.profile.saveChanges}
            </button>
          </form>

          {/* Storage & Danger Zone */}
          <div className="space-y-4">
            {Boolean(profile?.is_supporter) && (
              <div className="bg-carbon border border-arcade-amber/50 p-5 space-y-2.5">
                <div className="flex items-center gap-2 font-display text-sm font-bold uppercase text-arcade-amber">
                  <Crown className="h-4 w-4" />
                  <span>{t.profile.supporterActiveTitle}</span>
                </div>
                <p className="text-xs font-mono text-silver-gray">
                  {t.profile.supporterActiveThanks}
                </p>
                <button
                  type="button"
                  onClick={() => setTab("supporter")}
                  className="w-full border border-arcade-amber/60 bg-obsidian hover:bg-arcade-amber/10 px-3 py-2 text-xs font-mono text-arcade-amber"
                >
                  {t.profile.extendMembership}
                </button>
              </div>
            )}

            <div className="bg-carbon border border-charcoal p-5 space-y-3">
              <div className="flex items-center gap-2 font-display text-sm font-bold uppercase">
                <HardDrive className="h-4 w-4 text-arcade-amber" />
                <span>{t.profile.localRomCacheTitle}</span>
              </div>
              <p className="text-xs font-mono text-silver-gray">
                {cacheUsage.count} ROM(s) in IndexedDB (
                {(cacheUsage.totalBytes / (1024 * 1024)).toFixed(1)} MB)
              </p>
              <button
                type="button"
                onClick={() => void handleClearCache()}
                disabled={cacheUsage.count === 0}
                className="w-full border border-steel bg-obsidian hover:border-pure-white px-3 py-2 text-xs font-mono text-pure-white disabled:opacity-40"
              >
                {t.profile.clearRomCache}
              </button>
            </div>

            <div className="bg-carbon border border-red-900/50 p-5 space-y-3">
              <div className="flex items-center gap-2 font-display text-sm font-bold uppercase text-red-400">
                <Trash2 className="h-4 w-4" />
                <span>{t.profile.deleteAccountTitle}</span>
              </div>
              <p className="text-[11px] font-mono text-muted-gray">
                {t.profile.deleteAccountDesc}
              </p>
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="w-full border border-red-500/50 text-red-300 hover:bg-red-950/40 px-3 py-2 text-xs font-mono uppercase"
                >
                  {t.profile.requestDeletion}
                </button>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleDeleteAccount()}
                    className="w-full bg-red-600 text-pure-white px-3 py-2 text-xs font-mono font-bold uppercase"
                  >
                    {deleting ? t.profile.deleting : t.profile.confirmDeletion}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="w-full border border-charcoal px-3 py-1.5 text-xs font-mono text-silver-gray"
                  >
                    {t.common.cancel}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "scores" && (
        <MyScoresTab
          scores={scores}
          loading={scoresLoading}
          error={scoresError}
          onRetry={() => void loadScores()}
          userProfile={{
            username: profile?.username || username || "jugador",
            avatar_seed: profile?.avatar_seed,
            country_code: profile?.country_code,
          }}
          supabaseUrl={getSupabaseConfig().url}
          onPlayReplay={(replay) => {
            setActiveReplay(replay);
            trackModal("replay_player", "open", replay.game_slug);
          }}
        />
      )}

      {tab === "history" && (
        <MyHistoryTab
          matches={matches}
          loading={historyLoading}
          loadingMore={historyLoadingMore}
          hasMore={historyHasMore}
          error={historyError}
          onRetry={() => void loadHistory(0, false)}
          onLoadMore={() => void loadHistory(matches.length, true)}
        />
      )}

      {tab === "points" && user?.id && (
        <MyPointsTab userId={user.id} locale={locale} />
      )}

      {tab === "missions" && user?.id && (
        <MyMissionsTab
          userId={user.id}
          locale={locale}
          onClaimableChange={setClaimableMissionsCount}
        />
      )}

      {tab === "cosmetics" && user?.id && (
        <MyCosmeticsTab
          userId={user.id}
          locale={locale}
          onCosmeticChanged={() => void loadEquippedCosmetics()}
        />
      )}

      {tab === "supporter" && user?.id && (
        <SupporterTab
          userId={user.id}
          isSupporter={Boolean(profile?.is_supporter)}
          supporterSince={profile?.supporter_since}
        />
      )}

      {tab === "social" && (
        <div className="space-y-4">
          {socialError && (
            <div className="bg-carbon border border-arcade-magenta/60 p-3 text-xs font-mono text-arcade-magenta">
              Error al cargar seguidos/seguidores: {socialError}
            </div>
          )}
          {socialLoading ? (
            <div className="py-10 flex items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-arcade-magenta" />
            </div>
          ) : (
            <div className="space-y-6">
              <FriendsOnlinePanel followers={followers} following={following} locale={locale} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-carbon border border-charcoal p-4 space-y-3">
            <h3 className="font-display text-sm font-bold uppercase">
              Seguidores ({followers.length})
            </h3>
            {followers.length === 0 ? (
              <p className="text-xs font-mono text-muted-gray">{t.profile.noFollowersYet}</p>
            ) : (
              followers.map((f) => (
                <div
                  key={f.user_id}
                  className="flex items-center justify-between border-t border-charcoal pt-2 text-xs font-mono"
                >
                  <Link
                    href={`/u/${encodeURIComponent(f.username)}`}
                    className="flex items-center gap-2 hover:text-arcade-magenta"
                  >
                    <DiceBearAvatar seed={f.avatar_seed || f.username} size={24} />
                    <CountryFlag code={f.country_code} />
                    <span>@{f.username}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleRemoveFollower(f.user_id)}
                    className="text-muted-gray hover:text-arcade-magenta p-1"
                    title="Eliminar seguidor"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="bg-carbon border border-charcoal p-4 space-y-3">
            <h3 className="font-display text-sm font-bold uppercase">
              Siguiendo ({following.length})
            </h3>
            {following.length === 0 ? (
              <p className="text-xs font-mono text-muted-gray">
                {t.profile.notFollowingAnyone}
              </p>
            ) : (
              following.map((f) => (
                <div
                  key={f.user_id}
                  className="flex items-center justify-between border-t border-charcoal pt-2 text-xs font-mono"
                >
                  <Link
                    href={`/u/${encodeURIComponent(f.username)}`}
                    className="flex items-center gap-2 hover:text-arcade-magenta"
                  >
                    <DiceBearAvatar seed={f.avatar_seed || f.username} size={24} />
                    <CountryFlag code={f.country_code} />
                    <span>@{f.username}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleUnfollow(f.user_id)}
                    className="border border-charcoal px-2 py-1 text-[11px] text-silver-gray hover:text-pure-white"
                  >
                    Dejar de seguir
                  </button>
                </div>
              ))
            )}
          </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeReplay && (
        <ReplayPlayerModal
          replay={activeReplay}
          onClose={() => setActiveReplay(null)}
        />
      )}
    </div>
  );
}
