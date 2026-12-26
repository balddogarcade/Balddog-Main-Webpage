"use client";

import * as React from "react";
import { Check, Loader2, Vote } from "lucide-react";
import { GotwBanner } from "@/components/gotw/gotw-banner";
import { useAuth } from "@/components/auth/auth-context";
import type { Locale } from "@/i18n/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface GotwCandidateRow {
  game_id: string;
  votes_count: number;
  games: { title?: string; slug?: string; system?: string } | null;
}

export function GotwTab({ locale = "es" }: { locale?: Locale }) {
  const isEn = locale === "en";
  const { user, openAuthModal } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [week, setWeek] = React.useState<{
    id: string;
    iso_week: string;
    ends_at: string;
    game_slug: string;
    game_title: string;
  } | null>(null);
  const [candidates, setCandidates] = React.useState<GotwCandidateRow[]>([]);
  const [myVote, setMyVote] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data: weekRow } = await supabase
        .from("gotw_weeks")
        .select("id, iso_week, ends_at, games(slug, title)")
        .eq("status", "active")
        .order("starts_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!weekRow) {
        setWeek(null);
        return;
      }

      const g = weekRow.games as unknown as { slug?: string; title?: string } | null;
      setWeek({
        id: String(weekRow.id),
        iso_week: String(weekRow.iso_week),
        ends_at: String(weekRow.ends_at),
        game_slug: g?.slug || "",
        game_title: g?.title || "Arcade",
      });

      const { data: candRows } = await supabase
        .from("gotw_candidates")
        .select("game_id, votes_count, games(title, slug, system)")
        .eq("week_id", weekRow.id)
        .order("votes_count", { ascending: false });

      if (Array.isArray(candRows)) {
        setCandidates(candRows as unknown as GotwCandidateRow[]);
      }

      if (user?.id) {
        const { data: voteRow } = await supabase
          .from("gotw_votes")
          .select("game_id")
          .eq("week_id", weekRow.id)
          .eq("user_id", user.id)
          .maybeSingle();
        setMyVote(voteRow?.game_id ? String(voteRow.game_id) : null);
      }
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  React.useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const handleVote = async (gameId: string) => {
    if (!user) {
      openAuthModal("login", "gotw_vote");
      return;
    }
    if (!week) return;
    setFeedback(null);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.rpc("cast_gotw_vote", {
      p_week_id: week.id,
      p_game_id: gameId,
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setFeedback(isEn ? "Vote saved!" : "¡Voto registrado!");
    await load();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 bg-carbon border border-charcoal">
        <Loader2 className="h-5 w-5 animate-spin text-arcade-amber" />
      </div>
    );
  }

  if (!week) {
    return (
      <div className="bg-carbon border border-charcoal p-8 text-center text-sm text-muted-gray">
        {isEn ? "No active GOTW week right now." : "No hay semana GOTW activa por ahora."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <GotwBanner
        isoWeek={week.iso_week}
        gameSlug={week.game_slug}
        gameTitle={week.game_title}
        endsAtIso={week.ends_at}
        locale={locale}
      />

      {feedback && (
        <p className="text-xs font-mono text-arcade-amber">{feedback}</p>
      )}

      <div className="space-y-3">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white flex items-center gap-2">
          <Vote className="h-4 w-4 text-arcade-amber" aria-hidden="true" />
          {isEn ? "Vote for next week" : "Vota por la próxima semana"}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {candidates.map((c) => {
            const isVoted = myVote === c.game_id;
            return (
              <div
                key={c.game_id}
                className="bg-carbon border border-charcoal p-4 flex flex-col justify-between gap-3 rounded-none"
              >
                <div className="space-y-1">
                  <span className="font-mono text-[10px] uppercase text-arcade-cyan">
                    {c.games?.system || "ARCADE"}
                  </span>
                  <div className="font-display text-sm font-bold text-pure-white">
                    {c.games?.title || "Arcade"}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-muted-gray tabular-nums">
                    {c.votes_count} {isEn ? "votes" : "votos"}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleVote(c.game_id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[11px] font-bold uppercase rounded-none cursor-pointer ${
                      isVoted
                        ? "bg-emerald-500/20 border border-emerald-500/50 text-emerald-400"
                        : "bg-arcade-amber text-pure-black hover:opacity-90"
                    }`}
                  >
                    {isVoted && <Check className="h-3 w-3" />}
                    {isVoted ? (isEn ? "Voted" : "Votado") : isEn ? "Vote" : "Votar"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
