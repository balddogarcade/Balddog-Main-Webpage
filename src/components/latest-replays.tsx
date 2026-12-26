"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Film, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrackedLink } from "@/components/tracked-link";
import { ReplayCard } from "@/components/replays/replay-card";
import { useAuth } from "@/components/auth/auth-context";
import { trackModal, trackShare } from "@/lib/analytics";
import { trackMissionEvent } from "@/lib/mission-events";
import { buildShareUrlWithRef } from "@/lib/share-url";
import { copyShareUrlWithTracking } from "@/lib/share-tracking";
import type { LatestReplayItem } from "@/lib/arcade-stats";
import { fetchClanTagsByUsernames } from "@/lib/clan-tags";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useTranslation } from "@/components/i18n/locale-context";

const ReplayPlayerModal = dynamic(
  () =>
    import("@/components/replay-player-modal").then(
      (m) => m.ReplayPlayerModal
    ),
  { ssr: false }
);
import { localizePath } from "@/i18n/routing";

export function LatestReplays({ replays }: { replays: LatestReplayItem[] }) {
  const { locale, t } = useTranslation();
  const { profile: myProfile } = useAuth();
  const [activeReplay, setActiveReplay] =
    React.useState<LatestReplayItem | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [clanTags, setClanTags] = React.useState<Map<string, string>>(() => new Map());

  React.useEffect(() => {
    if (!replays || replays.length === 0) return;
    let active = true;
    const supabase = getSupabaseBrowserClient();
    void fetchClanTagsByUsernames(
      supabase,
      replays.slice(0, 16).map((r) => r.username)
    ).then((map) => {
      if (active) setClanTags(map);
    });
    return () => {
      active = false;
    };
  }, [replays]);

  const handleShare = async (item: LatestReplayItem) => {
    const rawUrl = `${window.location.origin}${localizePath(`/replays/${encodeURIComponent(item.id)}`, locale)}`;
    const url = buildShareUrlWithRef(rawUrl, myProfile?.username);
    const formattedScore = item.score.toLocaleString(
      locale === "en" ? "en-US" : "es-ES",
      { useGrouping: "always" },
    );
    const text = t.home.latestReplays.shareTextTemplate
      .replace("{username}", item.username)
      .replace("{game}", item.game_title)
      .replace("{score}", formattedScore);
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: `${item.game_title} — bald.dog ARCADE`, text, url });
        if (myProfile?.username) trackMissionEvent("share_link", { source: "latest_replays" });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await copyShareUrlWithTracking(rawUrl, myProfile?.username, "latest_replays");
    setCopiedId(item.id);
    setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2000);
  };

  if (!replays || replays.length === 0) {
    return null;
  }

  return (
    <section
      id="replays"
      className="relative overflow-hidden py-16 lg:py-24 border-b border-charcoal/60 bg-obsidian"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-35"
        style={{ backgroundImage: "url('/images/bg_repeticiones.webp')" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-obsidian/65 via-obsidian/45 to-obsidian/75"
      />
      <div className="relative z-10 mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <Badge variant="mono" className="border-steel text-silver-gray px-3 py-1">
              <Film className="h-3 w-3 mr-1.5 text-arcade-magenta" />
              <span>{t.home.latestReplays.badge}</span>
            </Badge>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-pure-white">
              {t.home.latestReplays.heading}
            </h2>
          </div>
          <TrackedLink
            href={localizePath("/rankings/?tab=replays", locale)}
            source="home_latest_replays"
            label={t.home.latestReplays.viewAll}
          >
            <Button variant="secondary" size="sm" className="gap-2 font-mono text-xs uppercase tracking-wider">
              <span>{t.home.latestReplays.viewAll}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </TrackedLink>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {replays.slice(0, 16).map((item) => (
            <ReplayCard
              key={item.id}
              item={{
                ...item,
                clan_tag: item.clan_tag ?? clanTags.get(item.username.toLowerCase()) ?? null,
              }}
              copied={copiedId === item.id}
              onShare={(target) => {
                void handleShare(target);
                trackShare("replay", target.id, "clipboard");
              }}
              onWatch={(target) => {
                setActiveReplay(target);
                trackModal("replay_player", "open", target.game_slug);
              }}
              trackingSource="home_latest_replays"
            />
          ))}
        </div>
      </div>

      {activeReplay && (
        <ReplayPlayerModal
          replay={activeReplay}
          onClose={() => setActiveReplay(null)}
        />
      )}
    </section>
  );
}
