"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Dices } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { getExpansionDictionary } from "@/i18n/expansion";
import { useAuth } from "@/components/auth/auth-context";
import type { RouletteCandidate } from "@/lib/roulette-utils";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const ArcadeRouletteModal = dynamic(
  () =>
    import("@/components/games/arcade-roulette-modal").then(
      (m) => m.ArcadeRouletteModal
    ),
  { ssr: false }
);

export function RouletteNavTrigger({ locale }: { locale: Locale }) {
  const router = useRouter();
  const { user, openAuthModal } = useAuth();
  const userId = user?.id;
  const t = getExpansionDictionary(locale).roulette;
  const [open, setOpen] = React.useState(false);
  const [games, setGames] = React.useState<RouletteCandidate[]>([]);
  const [playedSlugs, setPlayedSlugs] = React.useState<string[]>([]);
  const [loaded, setLoaded] = React.useState(false);

  const loadCatalog = React.useCallback(async () => {
    try {
      const supabase = getSupabaseBrowserClient();
      if (!loaded) {
        const { data, error } = await supabase
          .from("games")
          .select("id, slug, title, system, genre, cover_url, score_config")
          .order("title", { ascending: true })
          .limit(400);
        if (!error && Array.isArray(data)) {
          setGames(
            data.map((row) => ({
              id: String(row.id),
              slug: String(row.slug),
              title: String(row.title),
              system: String(row.system || "ARCADE"),
              genre: row.genre ? String(row.genre) : null,
              cover_url: row.cover_url ? String(row.cover_url) : null,
              has_leaderboard: Boolean(
                row.score_config &&
                  typeof row.score_config === "object" &&
                  (row.score_config as { lboard?: unknown }).lboard
              ),
            }))
          );
          setLoaded(true);
        }
      }
      if (userId) {
        const [hsRes, mhRes] = await Promise.all([
          supabase.from("high_scores").select("games(slug)").eq("user_id", userId).limit(300),
          supabase
            .from("match_history")
            .select("games(slug)")
            .contains("participant_ids", [userId])
            .limit(300),
        ]);
        const slugSet = new Set<string>();
        for (const r of [...(hsRes.data ?? []), ...(mhRes.data ?? [])]) {
          const g = r.games as unknown as { slug?: string } | null;
          if (g?.slug) slugSet.add(g.slug);
        }
        setPlayedSlugs(Array.from(slugSet));
      } else {
        setPlayedSlugs([]);
      }
    } catch {
      // silent fallback
    }
  }, [loaded, userId]);

  // Support PWA shortcut: /?roulette=1
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("roulette") === "1") {
      void Promise.resolve().then(async () => {
        await loadCatalog();
        setOpen(true);
      });
    }
  }, [loadCatalog]);

  const handleOpen = async () => {
    await loadCatalog();
    setOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleOpen()}
        title={t.triggerLabel}
        aria-label={t.triggerLabel}
        className="inline-flex items-center justify-center h-9 w-9 bg-carbon border border-charcoal hover:border-arcade-amber text-arcade-amber hover:text-pure-white rounded-none transition-colors cursor-pointer"
      >
        <Dices className="h-4 w-4" aria-hidden="true" />
      </button>

      {open && (
        <ArcadeRouletteModal
          games={games}
          playedSlugs={playedSlugs}
          locale={locale}
          isAuthenticated={Boolean(user)}
          onRequireAuth={() => openAuthModal("login", "roulette_unplayed")}
          onPlayGame={(game) => {
            setOpen(false);
            router.push(localizePath(`/games/${game.slug}`, locale));
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
