"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { ArcadePulseBento } from "@/components/pulse/arcade-pulse-bento";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function PulseLiveView({ locale }: { locale: Locale }) {
  const [loading, setLoading] = React.useState(true);
  const [recent1cc, setRecent1cc] = React.useState<
    Array<{ id: string; title: string; username: string; score: string; href: string }>
  >([]);
  const [hotBounties, setHotBounties] = React.useState<
    Array<{ id: string; title: string; potAp: number; href: string }>
  >([]);
  const [newGames, setNewGames] = React.useState<
    Array<{ slug: string; title: string; system: string }>
  >([]);
  const [newPlayers, setNewPlayers] = React.useState<
    Array<{ username: string; tag?: string }>
  >([]);

  React.useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const supabase = getSupabaseBrowserClient();
        const [statsRes, bountiesRes, gamesRes, profilesRes] = await Promise.all([
          supabase.rpc("get_public_arcade_stats"),
          supabase
            .from("bounties")
            .select("id, total_pot, bounty_type, games(title, slug)")
            .eq("status", "active")
            .order("total_pot", { ascending: false })
            .limit(3),
          supabase
            .from("games")
            .select("slug, title, system")
            .order("created_at", { ascending: false })
            .limit(3),
          supabase
            .from("profiles")
            .select("username")
            .eq("is_private", false)
            .order("created_at", { ascending: false })
            .limit(6),
        ]);

        if (!active) return;

        const numLocale = locale === "en" ? "en-US" : "es-ES";
        const latestReplays = (
          statsRes.data as {
            latest_replays?: Array<{
              id?: string;
              game_title?: string;
              username?: string;
              score?: number;
            }>;
          } | null
        )?.latest_replays;

        if (Array.isArray(latestReplays)) {
          setRecent1cc(
            latestReplays.slice(0, 4).map((r, i) => ({
              id: String(r.id ?? i),
              title: String(r.game_title ?? "Arcade"),
              username: String(r.username ?? "player"),
              score: Number(r.score ?? 0).toLocaleString(numLocale),
              href: localizePath(`/replays/${encodeURIComponent(String(r.id ?? ""))}`, locale),
            }))
          );
        }

        if (!bountiesRes.error && Array.isArray(bountiesRes.data)) {
          setHotBounties(
            bountiesRes.data.map((b) => {
              const g = b.games as unknown as { title?: string; slug?: string } | null;
              return {
                id: String(b.id),
                title: g?.title || "Arcade",
                potAp: Number(b.total_pot ?? 0),
                href: g?.slug
                  ? localizePath(`/games/${g.slug}`, locale)
                  : localizePath("/rankings", locale),
              };
            })
          );
        }

        if (!gamesRes.error && Array.isArray(gamesRes.data)) {
          setNewGames(
            gamesRes.data.map((g) => ({
              slug: String(g.slug),
              title: String(g.title),
              system: String(g.system || "ARCADE"),
            }))
          );
        }

        if (!profilesRes.error && Array.isArray(profilesRes.data)) {
          setNewPlayers(
            profilesRes.data
              .filter((p) => Boolean(p.username))
              .map((p) => ({ username: String(p.username) }))
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [locale]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 bg-carbon border border-charcoal">
        <Loader2 className="h-5 w-5 animate-spin text-arcade-magenta" aria-hidden="true" />
      </div>
    );
  }

  return (
    <ArcadePulseBento
      locale={locale}
      showHeaderLink={false}
      recent1cc={recent1cc}
      hotBounties={hotBounties}
      newGames={newGames}
      newPlayers={newPlayers}
    />
  );
}
