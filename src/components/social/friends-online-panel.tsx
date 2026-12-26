"use client";

import * as React from "react";
import Link from "next/link";
import { Radio, Users } from "lucide-react";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { useArcadePresence } from "@/hooks/use-arcade-presence";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";

export interface SimpleFollowUser {
  user_id: string;
  username: string;
  avatar_seed?: string | null;
}

export function FriendsOnlinePanel({
  followers,
  following,
  locale = "es",
}: {
  followers: SimpleFollowUser[];
  following: SimpleFollowUser[];
  locale?: Locale;
}) {
  const isEn = locale === "en";
  const { livePlayers } = useArcadePresence();

  const mutualFriends = React.useMemo(() => {
    const followerIds = new Set(followers.map((f) => f.user_id));
    return following.filter((f) => followerIds.has(f.user_id));
  }, [followers, following]);

  const liveByUserId = React.useMemo(() => {
    const map = new Map<string, (typeof livePlayers)[number]>();
    for (const p of livePlayers) map.set(p.user_id, p);
    return map;
  }, [livePlayers]);

  const onlineFriends = mutualFriends.filter((f) => liveByUserId.has(f.user_id));
  const offlineFriends = mutualFriends.filter((f) => !liveByUserId.has(f.user_id));

  return (
    <section className="bg-carbon border border-charcoal p-4 space-y-3 rounded-none">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="font-display text-sm font-bold uppercase flex items-center gap-2 text-pure-white">
          <Users className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          {isEn ? "Friends Online" : "Amigos Online"} ({onlineFriends.length}/{mutualFriends.length})
        </h3>
        <span className="font-mono text-[10px] uppercase text-muted-gray">
          {isEn ? "Mutual follows" : "Seguimiento mutuo"}
        </span>
      </div>

      {mutualFriends.length === 0 ? (
        <p className="text-xs font-mono text-muted-gray">
          {isEn
            ? "Follow players who follow you back to see them live here."
            : "Sigue a jugadores que también te sigan para verlos en vivo aquí."}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {onlineFriends.map((f) => {
            const live = liveByUserId.get(f.user_id)!;
            return (
              <div
                key={f.user_id}
                className="flex items-center justify-between gap-2 px-3 py-2 bg-obsidian border border-emerald-500/40 rounded-none"
              >
                <Link
                  href={localizePath(`/u/${encodeURIComponent(f.username)}`, locale)}
                  className="flex items-center gap-2 min-w-0 hover:text-arcade-amber"
                >
                  <DiceBearAvatar seed={f.avatar_seed || f.username} size={24} />
                  <div className="min-w-0">
                    <div className="font-mono text-xs text-pure-white truncate inline-flex items-center gap-1.5">
                      <Radio className="h-3 w-3 text-emerald-400 animate-pulse shrink-0" aria-hidden="true" />
                      @{f.username}
                    </div>
                    <div className="font-mono text-[10px] text-emerald-400 truncate">
                      {live.game_title} · {live.mode === "1cc" ? "1CC" : "FREE"}
                    </div>
                  </div>
                </Link>
                <Link
                  href={localizePath(`/games/${encodeURIComponent(live.game_slug)}`, locale)}
                  className="font-mono text-[10px] uppercase text-arcade-cyan hover:text-pure-white shrink-0"
                >
                  {isEn ? "Play" : "Jugar"}
                </Link>
              </div>
            );
          })}
          {offlineFriends.slice(0, 6).map((f) => (
            <Link
              key={f.user_id}
              href={localizePath(`/u/${encodeURIComponent(f.username)}`, locale)}
              className="flex items-center gap-2 px-3 py-2 bg-obsidian border border-charcoal hover:border-steel rounded-none opacity-75"
            >
              <DiceBearAvatar seed={f.avatar_seed || f.username} size={22} />
              <span className="font-mono text-xs text-silver-gray truncate">@{f.username}</span>
              <span className="ml-auto font-mono text-[10px] text-muted-gray">
                {isEn ? "Offline" : "Offline"}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
