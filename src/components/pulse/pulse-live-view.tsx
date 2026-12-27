"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { ArcadePulseBento } from "@/components/pulse/arcade-pulse-bento";
import { useAuth } from "@/components/auth/auth-context";
import { useArcadePresence } from "@/hooks/use-arcade-presence";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import {
  parseArcadePulsePayload,
  type ArcadePulsePayload,
} from "@/lib/pulse-utils";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function PulseLiveView({ locale }: { locale: Locale }) {
  const { user } = useAuth();
  const { livePlayers } = useArcadePresence();
  const [scope, setScope] = React.useState<"global" | "following" | "clan">("global");
  const [scopeUserIds, setScopeUserIds] = React.useState<Set<string> | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [pulse, setPulse] = React.useState<ArcadePulsePayload>({
    recent1cc: [],
    hotBounties: [],
    recentMedals: [],
    recentRanks: [],
    recentPlays: [],
    recentDownloads: [],
    newGames: [],
    newPlayers: [],
  });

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
        if (!active) return;
        setPulse(
          parseArcadePulsePayload(
            data,
            locale,
            (slug) => localizePath(`/games/${slug}`, locale),
            localizePath("/games/bounties", locale),
            localizePath("/rankings", locale)
          )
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
      recent1cc={pulse.recent1cc}
      hotBounties={pulse.hotBounties}
      recentMedals={pulse.recentMedals}
      recentRanks={pulse.recentRanks}
      recentPlays={pulse.recentPlays}
      recentDownloads={pulse.recentDownloads}
      newGames={pulse.newGames}
      newPlayers={pulse.newPlayers}
      onScopeChange={(next) => setScope(next)}
    />
  );
}
