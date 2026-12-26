"use client";

import * as React from "react";
import { Flag, ShieldCheck, Star } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { getExpansionDictionary } from "@/i18n/expansion";
import type { Locale } from "@/i18n/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface ReviewRow {
  id: string;
  gameplay: number;
  art_sound: number;
  difficulty_1cc: number;
  addiction: number;
  comment: string;
  has_verified_1cc: boolean;
  helpful_count: number;
  created_at: string;
}

export function GameReviewsSection({
  gameId,
  locale = "es",
}: {
  gameId: string;
  locale?: Locale;
}) {
  const isEn = locale === "en";
  const t = getExpansionDictionary(locale).reviews;
  const { user, openAuthModal } = useAuth();
  const [reviews, setReviews] = React.useState<ReviewRow[]>([]);
  const [loaded, setLoaded] = React.useState(false);
  const [formOpen, setFormOpen] = React.useState(false);
  const [gameplay, setGameplay] = React.useState(4);
  const [artSound, setArtSound] = React.useState(4);
  const [difficulty1cc, setDifficulty1cc] = React.useState(3);
  const [addiction, setAddiction] = React.useState(4);
  const [comment, setComment] = React.useState("");
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("game_reviews")
      .select(
        "id, gameplay, art_sound, difficulty_1cc, addiction, comment, has_verified_1cc, helpful_count, created_at"
      )
      .eq("game_id", gameId)
      .eq("is_hidden", false)
      .order("helpful_count", { ascending: false })
      .limit(10);
    if (!error && Array.isArray(data)) {
      setReviews(data as ReviewRow[]);
    }
    setLoaded(true);
  }, [gameId]);

  React.useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login", `review_${gameId}`);
      return;
    }
    setFeedback(null);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.rpc("upsert_game_review", {
      p_game_id: gameId,
      p_gameplay: gameplay,
      p_art_sound: artSound,
      p_difficulty_1cc: difficulty1cc,
      p_addiction: addiction,
      p_comment: comment.trim(),
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setFormOpen(false);
    setComment("");
    setFeedback(isEn ? "Review saved!" : "¡Reseña publicada!");
    await load();
  };

  const handleReport = async (reviewId: string) => {
    if (!user) {
      openAuthModal("login", `report_review_${reviewId}`);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    await supabase.rpc("report_content", {
      p_target_type: "game_review",
      p_target_id: reviewId,
      p_reason: "Community report",
    });
    setFeedback(isEn ? "Report submitted." : "Reporte enviado.");
    await load();
  };

  if (!loaded) return null;

  return (
    <section className="bg-carbon border border-charcoal p-5 space-y-4 rounded-none">
      <div className="flex items-center justify-between gap-2 border-b border-charcoal pb-3 flex-wrap">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
          {t.title} ({reviews.length})
        </h2>
        <button
          type="button"
          onClick={() => {
            if (!user) openAuthModal("login", `review_${gameId}`);
            else setFormOpen((p) => !p);
          }}
          className="px-3 py-1 bg-obsidian border border-steel hover:border-arcade-amber text-xs font-mono text-arcade-amber uppercase rounded-none cursor-pointer"
        >
          {t.writeReview}
        </button>
      </div>

      {feedback && (
        <p className="text-xs font-mono text-arcade-amber">{feedback}</p>
      )}

      {formOpen && (
        <form onSubmit={(e) => void handleSubmit(e)} className="bg-obsidian border border-charcoal p-4 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            {[
              { label: t.catGameplay, val: gameplay, set: setGameplay },
              { label: t.catArtSound, val: artSound, set: setArtSound },
              { label: t.catDifficulty1cc, val: difficulty1cc, set: setDifficulty1cc },
              { label: t.catAddiction, val: addiction, set: setAddiction },
            ].map((c) => (
              <label key={c.label} className="space-y-1">
                <span className="block text-muted-gray">{c.label}: {c.val}</span>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={c.val}
                  onChange={(e) => c.set(Number(e.target.value))}
                  className="w-full accent-arcade-magenta"
                />
              </label>
            ))}
          </div>
          <textarea
            maxLength={500}
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={isEn ? "Share your thoughts (max 500 chars)..." : "Comparte tu opinión (máx. 500 caracteres)..."}
            className="w-full bg-carbon border border-charcoal px-3 py-2 text-xs text-pure-white rounded-none"
          />
          <button
            type="submit"
            className="px-4 py-1.5 bg-arcade-magenta text-pure-white font-display text-xs font-bold uppercase rounded-none cursor-pointer"
          >
            {t.submitReview}
          </button>
        </form>
      )}

      {reviews.length === 0 ? (
        <p className="text-xs text-muted-gray">
          {isEn ? "No reviews yet for this title." : "Aún no hay reseñas para este juego."}
        </p>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => {
            const avg =
              (rev.gameplay + rev.art_sound + rev.difficulty_1cc + rev.addiction) / 4;
            return (
              <article
                key={rev.id}
                className="bg-obsidian border border-charcoal p-4 space-y-2 rounded-none"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="inline-flex items-center gap-1.5 font-mono text-xs text-arcade-amber font-bold">
                    <Star className="h-3.5 w-3.5" aria-hidden="true" />
                    {avg.toFixed(1)} / 5
                  </div>
                  <div className="flex items-center gap-2">
                    {rev.has_verified_1cc && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 font-mono text-[10px] uppercase">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        {t.verified1ccBadge}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleReport(rev.id)}
                      className="text-muted-gray hover:text-arcade-magenta cursor-pointer"
                      aria-label={t.report}
                      title={t.report}
                    >
                      <Flag className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                {rev.comment && (
                  <p className="text-xs text-silver-gray leading-relaxed">{rev.comment}</p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
