"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import { useInView } from "react-intersection-observer";
import { ReplayCard } from "@/components/replays/replay-card";
import { trackModal, trackShare } from "@/lib/analytics";

const ReplayPlayerModal = dynamic(
  () =>
    import("@/components/replay-player-modal").then(
      (m) => m.ReplayPlayerModal
    ),
  { ssr: false }
);
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";
import type { LatestReplayItem } from "@/lib/arcade-stats";
import { recordNonFatal } from "@/lib/diagnostics";
import { getPublicReplaysPage } from "@/lib/replays";

const PAGE_SIZE = 24;

export function ReplaysTab() {
  const { locale, t } = useTranslation();
  const [items, setItems] = React.useState<LatestReplayItem[]>([]);
  const [hasMore, setHasMore] = React.useState(true);
  const [initialLoading, setInitialLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [activeReplay, setActiveReplay] = React.useState<LatestReplayItem | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const offsetRef = React.useRef(0);
  const loadingRef = React.useRef(false);
  const hasMoreRef = React.useRef(true);

  const { ref: sentinelRef, inView } = useInView({
    rootMargin: "300px 0px",
  });

  React.useEffect(() => {
    let active = true;
    loadingRef.current = true;
    getPublicReplaysPage(PAGE_SIZE, 0)
      .then((page) => {
        if (!active) return;
        setItems(page.items);
        offsetRef.current = page.items.length;
        hasMoreRef.current = page.hasMore;
        setHasMore(page.hasMore);
      })
      .catch((err) => {
        if (!active) return;
        recordNonFatal(err, { area: "rankings", action: "load_replays_initial" });
        hasMoreRef.current = false;
        setHasMore(false);
      })
      .finally(() => {
        loadingRef.current = false;
        if (active) {
          setInitialLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    if (!inView || initialLoading || !hasMore || loadingRef.current) return;
    let active = true;
    loadingRef.current = true;
    Promise.resolve()
      .then(() => {
        if (active) setLoadingMore(true);
        return getPublicReplaysPage(PAGE_SIZE, offsetRef.current);
      })
      .then((page) => {
        if (!active) return;
        setItems((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          const next = page.items.filter((item) => !seen.has(item.id));
          return [...prev, ...next];
        });
        offsetRef.current += page.items.length;
        hasMoreRef.current = page.hasMore;
        setHasMore(page.hasMore);
      })
      .catch((err) => {
        if (!active) return;
        recordNonFatal(err, { area: "rankings", action: "load_replays_page" });
        hasMoreRef.current = false;
        setHasMore(false);
      })
      .finally(() => {
        loadingRef.current = false;
        if (active) setLoadingMore(false);
      });
    return () => {
      active = false;
    };
  }, [inView, initialLoading, hasMore]);

  const handleShare = async (item: LatestReplayItem) => {
    const url = `${window.location.origin}${localizePath(`/replays/${encodeURIComponent(item.id)}`, locale)}`;
    const text = t.home.latestReplays.shareTextTemplate
      .replace("{username}", item.username)
      .replace("{game}", item.game_title)
      .replace("{score}", item.score.toLocaleString(locale === "en" ? "en-US" : "es-ES", { useGrouping: "always" }));
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: `${item.game_title} — bald.dog ARCADE`, text, url });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  if (initialLoading) {
    return (
      <div className="py-12 flex justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-arcade-magenta" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-carbon border border-charcoal p-8 text-center text-xs font-mono text-muted-gray">
        {t.rankings.replaysEmpty}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {items.map((item) => (
          <ReplayCard
            key={item.id}
            item={item}
            copied={copiedId === item.id}
            onShare={(target) => {
              void handleShare(target);
              trackShare("replay", target.id, "clipboard");
            }}
            onWatch={(target) => {
              setActiveReplay(target);
              trackModal("replay_player", "open", target.game_slug);
            }}
            trackingSource="rankings_replays"
          />
        ))}
      </div>

      {hasMore && (
        <div ref={sentinelRef} className="py-6 flex justify-center">
          {loadingMore && (
            <Loader2 className="h-5 w-5 animate-spin text-arcade-magenta" />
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
