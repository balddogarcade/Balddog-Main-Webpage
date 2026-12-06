"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { useInView } from "react-intersection-observer";
import { ReplayCard } from "@/components/replays/replay-card";
import { ReplayPlayerModal } from "@/components/replay-player-modal";
import { trackModal, trackShare } from "@/lib/analytics";
import type { LatestReplayItem } from "@/lib/arcade-stats";
import { recordNonFatal } from "@/lib/diagnostics";
import { getPublicReplaysPage } from "@/lib/replays";

const PAGE_SIZE = 24;

export function ReplaysTab() {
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
    const url = `${window.location.origin}/replays/${encodeURIComponent(item.id)}`;
    const text = `Mira esta repetición de ${item.username} en ${item.game_title} (${item.score.toLocaleString("es-ES", { useGrouping: "always" })} pts) en bald.dog ARCADE`;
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
        No hay repeticiones públicas registradas todavía.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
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
