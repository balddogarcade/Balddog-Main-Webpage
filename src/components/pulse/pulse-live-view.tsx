"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { ArcadePulseBento } from "@/components/pulse/arcade-pulse-bento";
import { useAuth } from "@/components/auth/auth-context";
import { useArcadePresence } from "@/hooks/use-arcade-presence";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function PulseLiveView({ locale }: { locale: Locale }) {
  const { user } = useAuth();
  const { livePlayers } = useArcadePresence();
  const [scope, setScope] = React.useState<"global" | "following" | "clan">("global");
  const [scopeUserIds, setScopeUserIds] = React.useState<Set<string> | null>(null);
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
        if (scope === "following" && user?.id) {
          const { data: fRows } = await supabase
            .from("user_follows")
            .select("following_id")
            .eq("follower_id", user.id);
          if (active) {
            setScopeUserIds(new Set((fRows ?? []).map((r) => String(r.following_id))));
          }
        } else if (scope === "clan" && user?.id) {
          const { data: myClan } = await supabase
            .from("clan_members")
            .select("clan_id")
            .eq("user_id", user.id)
            .maybeSingle();
          if (myClan?.clan_id) {
            const { data: members } = await supabase
              .from("clan_members")
              .select("user_id")
              .eq("clan_id", myClan.clan_id);
            if (active) {
              setScopeUserIds(new Set((members ?? []).map((m) => String(m.user_id))));
            }
          } else if (active) {
            setScopeUserIds(new Set());
          }
        } else if (active) {
          setScopeUserIds(null);
        }
        const { data } = await supabase.rpc("get_arcade_pulse", { p_scope: scope });
        if (!active || !data || typeof data !== "object") return;
        const numLocale = locale === "en" ? "en-US" : "es-ES";
        const pulse = data as {
          recent_1cc?: Array<{ id?: string; title?: string; slug?: string; username?: string; score?: number }>;
          hot_bounties?: Array<{ id?: string; title?: string; slug?: string; pot_ap?: number }>;
          new_games?: Array<{ slug?: string; title?: string; system?: string }>;
          new_players?: Array<{ username?: string; tag?: string }>;
        };
        setRecent1cc(
          (pulse.recent_1cc ?? []).map((r, i) => ({
            id: String(r.id ?? i),
            title: String(r.title ?? "Arcade"),
            username: String(r.username ?? "player"),
            score: Number(r.score ?? 0).toLocaleString(numLocale),
            href: r.slug ? localizePath(`/games/${r.slug}`, locale) : localizePath("/rankings", locale),
          }))
        );
        setHotBounties(
          (pulse.hot_bounties ?? []).map((b, i) => ({
            id: String(b.id ?? i),
            title: String(b.title ?? "Arcade"),
            potAp: Number(b.pot_ap ?? 0),
            href: b.slug ? localizePath(`/games/${b.slug}`, locale) : localizePath("/bounties", locale),
          }))
        );
        setNewGames(
          (pulse.new_games ?? []).map((g) => ({
            slug: String(g.slug ?? ""),
            title: String(g.title ?? "Arcade"),
            system: String(g.system ?? "ARCADE"),
          }))
        );
        setNewPlayers(
          (pulse.new_players ?? [])
            .filter((p) => Boolean(p.username))
            .map((p) => ({ username: String(p.username), tag: p.tag ?? undefined }))
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [locale, scope, user?.id]);

  const filteredLivePlayers = React.useMemo(() => {
    if (!scopeUserIds) return livePlayers;
    return livePlayers.filter((p) => scopeUserIds.has(p.user_id));
  }, [livePlayers, scopeUserIds]);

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
      scope={scope}
      liveCount={filteredLivePlayers.length}
      livePlayers={filteredLivePlayers}
      recent1cc={recent1cc}
      hotBounties={hotBounties}
      newGames={newGames}
      newPlayers={newPlayers}
      onScopeChange={(next) => setScope(next)}
    />
  );
}
