"use client";

import * as React from "react";
import { useAuth } from "@/components/auth/auth-context";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const REACTIONS = [
  { id: "gg", label: "GG" },
  { id: "fire", label: "🔥" },
  { id: "mindblown", label: "🤯" },
  { id: "crown", label: "👑" },
] as const;

type ReactionKey = (typeof REACTIONS)[number]["id"];

export function ReplayReactionsBar({
  replayId,
  compact = false,
}: {
  replayId: string;
  compact?: boolean;
}) {
  const { user, openAuthModal } = useAuth();
  const [counts, setCounts] = React.useState<Record<ReactionKey, number>>({
    gg: 0,
    fire: 0,
    mindblown: 0,
    crown: 0,
  });
  const [mine, setMine] = React.useState<Set<ReactionKey>>(new Set());

  React.useEffect(() => {
    let active = true;
    async function load() {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("replay_reactions")
        .select("reaction, user_id")
        .eq("replay_id", replayId);
      if (error || !active || !Array.isArray(data)) return;

      const nextCounts: Record<ReactionKey, number> = { gg: 0, fire: 0, mindblown: 0, crown: 0 };
      const nextMine = new Set<ReactionKey>();
      for (const row of data) {
        const key = row.reaction as ReactionKey;
        if (key in nextCounts) nextCounts[key] += 1;
        if (user?.id && row.user_id === user.id) nextMine.add(key);
      }
      setCounts(nextCounts);
      setMine(nextMine);
    }
    void load();
    return () => {
      active = false;
    };
  }, [replayId, user?.id]);

  const toggle = async (reaction: ReactionKey) => {
    if (!user) {
      openAuthModal("login", `react_replay_${replayId}`);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    const hasIt = mine.has(reaction);
    setMine((prev) => {
      const next = new Set(prev);
      if (hasIt) next.delete(reaction);
      else next.add(reaction);
      return next;
    });
    setCounts((prev) => ({
      ...prev,
      [reaction]: Math.max(0, prev[reaction] + (hasIt ? -1 : 1)),
    }));

    if (hasIt) {
      await supabase
        .from("replay_reactions")
        .delete()
        .eq("replay_id", replayId)
        .eq("user_id", user.id)
        .eq("reaction", reaction);
    } else {
      await supabase.from("replay_reactions").insert({
        replay_id: replayId,
        user_id: user.id,
        reaction,
      });
    }
  };

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2",
        compact ? "" : "pt-3 border-t border-charcoal"
      )}
    >
      {REACTIONS.map((r) => {
        const active = mine.has(r.id);
        return (
          <button
            key={r.id}
            type="button"
            onClick={() => void toggle(r.id)}
            className={cn(
              "inline-flex items-center gap-1.5 border font-mono rounded-none transition-colors cursor-pointer",
              compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
              active
                ? "border-arcade-magenta bg-arcade-magenta/15 text-pure-white font-bold"
                : "border-charcoal bg-obsidian text-silver-gray hover:border-steel hover:text-pure-white"
            )}
          >
            <span>{r.label}</span>
            <span className="tabular-nums text-[11px]">{counts[r.id]}</span>
          </button>
        );
      })}
    </div>
  );
}
