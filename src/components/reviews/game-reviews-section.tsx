"use client";

import * as React from "react";
import Link from "next/link";
import { Flag, ShieldCheck, Star, ThumbsUp, Trash2 } from "lucide-react";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { useAuth } from "@/components/auth/auth-context";
import { getExpansionDictionary } from "@/i18n/expansion";
import { dispatchCommunityEvent } from "@/lib/community-events";
import { computeReviewCategoryAverages, ratingToPercent } from "@/lib/reviews-utils";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface ReviewRow {
  id: string;
  user_id: string;
  gameplay: number;
  art_sound: number;
  difficulty_1cc: number;
  addiction: number;
  comment: string;
  has_verified_1cc: boolean;
  helpful_count: number;
  created_at: string;
  profiles?: { username?: string; avatar_seed?: string | null } | null;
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
  const [myVotes, setMyVotes] = React.useState<Set<string>>(new Set());
  const [loaded, setLoaded] = React.useState(false);
  const [formOpen, setFormOpen] = React.useState(false);
  const [gameplay, setGameplay] = React.useState(4);
  const [artSound, setArtSound] = React.useState(4);
  const [difficulty1cc, setDifficulty1cc] = React.useState(3);
  const [addiction, setAddiction] = React.useState(4);
  const [comment, setComment] = React.useState("");
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const userId = user?.id;
  const myExistingReview = React.useMemo(
    () => (userId ? reviews.find((r) => r.user_id === userId) ?? null : null),
    [reviews, userId]
  );

  const load = React.useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("game_reviews")
      .select(
        "id, user_id, gameplay, art_sound, difficulty_1cc, addiction, comment, has_verified_1cc, helpful_count, created_at, profiles(username, avatar_seed)"
      )
      .eq("game_id", gameId)
      .eq("is_hidden", false)
      .order("helpful_count", { ascending: false })
      .limit(10);
    if (!error && Array.isArray(data)) {
      const list = data as unknown as ReviewRow[];
      setReviews(list);
      if (userId && list.length > 0) {
        const { data: voteData } = await supabase
          .from("game_review_votes")
          .select("review_id")
          .eq("user_id", userId)
          .in("review_id", list.map((r) => r.id));
        if (Array.isArray(voteData)) {
          setMyVotes(new Set(voteData.map((v) => String(v.review_id))));
        }
      }
    }
    setLoaded(true);
  }, [gameId, userId]);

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
      setFeedback(
        error.message.includes("PLAY_REQUIRED")
          ? isEn
            ? "Play at least 1 session of this game before posting a review."
            : "Juega al menos 1 partida de este título antes de publicar una reseña."
          : error.message
      );
      return;
    }
    setFormOpen(false);
    setFeedback(
      myExistingReview
        ? isEn ? "Review updated!" : "¡Reseña actualizada!"
        : isEn ? "Review saved!" : "¡Reseña publicada!"
    );
    await load();
  };

  const handleToggleHelpful = async (reviewId: string) => {
    if (!user) {
      openAuthModal("login", `vote_review_${reviewId}`);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("toggle_game_review_helpful", {
      p_review_id: reviewId,
    });
    if (error || !data) return;
    const res = data as { helpful?: boolean; helpful_count?: number };
    setMyVotes((prev) => {
      const next = new Set(prev);
      if (res.helpful) next.add(reviewId);
      else next.delete(reviewId);
      return next;
    });
    setReviews((prev) =>
      prev.map((r) =>
        r.id === reviewId ? { ...r, helpful_count: Number(res.helpful_count ?? r.helpful_count) } : r
      )
    );
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (confirmDeleteId !== reviewId) {
      setConfirmDeleteId(reviewId);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.rpc("delete_my_game_review", {
      p_review_id: reviewId,
    });
    setConfirmDeleteId(null);
    setFeedback(
      error
        ? error.message
        : isEn ? "Review deleted." : "Reseña eliminada."
    );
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
    dispatchCommunityEvent({
      type: "content_reported",
      title: "Review Reported for Moderation",
      description: `Review ID \`${reviewId}\` was flagged by a community member.`,
      url: "https://bald.dog/en/",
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
            if (!user) {
              openAuthModal("login", `review_${gameId}`);
              return;
            }
            if (!formOpen) {
              if (myExistingReview) {
                setGameplay(myExistingReview.gameplay);
                setArtSound(myExistingReview.art_sound);
                setDifficulty1cc(myExistingReview.difficulty_1cc);
                setAddiction(myExistingReview.addiction);
                setComment(myExistingReview.comment ?? "");
              } else {
                setGameplay(4);
                setArtSound(4);
                setDifficulty1cc(3);
                setAddiction(4);
                setComment("");
              }
            }
            setFormOpen((p) => !p);
          }}
          className="px-3 py-1 bg-obsidian border border-steel hover:border-arcade-amber text-xs font-mono text-arcade-amber uppercase rounded-none cursor-pointer"
        >
          {myExistingReview
            ? isEn ? "Edit my review" : "Editar mi reseña"
            : t.writeReview}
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
          {(() => {
            const summary = computeReviewCategoryAverages(reviews);
            const categories = [
              { label: t.catGameplay, val: summary.gameplay, barClass: "bg-arcade-cyan" },
              { label: t.catArtSound, val: summary.art_sound, barClass: "bg-arcade-magenta" },
              { label: t.catDifficulty1cc, val: summary.difficulty_1cc, barClass: "bg-arcade-amber" },
              { label: t.catAddiction, val: summary.addiction, barClass: "bg-emerald-400" },
            ];
            return (
              <div className="bg-obsidian border border-charcoal p-4 grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-4 items-center rounded-none">
                <div className="flex flex-col items-center justify-center sm:border-r sm:border-charcoal sm:pr-4">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted-gray">
                    {isEn ? "Community Avg" : "Promedio"}
                  </span>
                  <div className="inline-flex items-center gap-1.5 mt-1">
                    <Star className="h-4 w-4 text-arcade-amber" aria-hidden="true" />
                    <span className="font-display text-2xl font-bold text-pure-white tabular-nums">
                      {summary.overallAverage.toFixed(1)}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-muted-gray tabular-nums">
                    {summary.count} {isEn ? (summary.count === 1 ? "review" : "reviews") : (summary.count === 1 ? "reseña" : "reseñas")}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                  {categories.map((cat) => (
                    <div key={cat.label} className="space-y-1">
                      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
                        <span className="text-silver-gray truncate">{cat.label}</span>
                        <span className="text-pure-white font-bold tabular-nums">{cat.val.toFixed(1)} / 5</span>
                      </div>
                      <div className="h-1.5 w-full bg-pure-black overflow-hidden">
                        <div
                          className={`h-full ${cat.barClass} transition-[width] duration-300`}
                          style={{ width: `${ratingToPercent(cat.val)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
          {reviews.map((rev) => {
            const avg =
              (rev.gameplay + rev.art_sound + rev.difficulty_1cc + rev.addiction) / 4;
            const author = rev.profiles?.username || "player";
            const voted = myVotes.has(rev.id);
            return (
              <article
                key={rev.id}
                className="bg-obsidian border border-charcoal p-4 space-y-2 rounded-none"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <Link
                      href={localizePath(`/u/${encodeURIComponent(author)}`, locale)}
                      className="inline-flex items-center gap-2 text-xs font-mono text-pure-white hover:text-arcade-amber"
                    >
                      <DiceBearAvatar seed={rev.profiles?.avatar_seed || author} size={22} />
                      @{author}
                    </Link>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-arcade-amber font-bold">
                      <Star className="h-3.5 w-3.5" aria-hidden="true" />
                      {avg.toFixed(1)} / 5
                    </span>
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
                      onClick={() => void handleToggleHelpful(rev.id)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 border font-mono text-[10px] rounded-none cursor-pointer ${
                        voted
                          ? "border-arcade-cyan/60 bg-arcade-cyan/15 text-arcade-cyan"
                          : "border-charcoal bg-carbon text-muted-gray hover:text-pure-white"
                      }`}
                    >
                      <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                      <span className="tabular-nums">{rev.helpful_count}</span>
                    </button>
                    {userId === rev.user_id && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteReview(rev.id)}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 border font-mono text-[10px] rounded-none cursor-pointer ${
                          confirmDeleteId === rev.id
                            ? "border-arcade-magenta bg-arcade-magenta/20 text-arcade-magenta font-bold"
                            : "border-charcoal bg-carbon text-muted-gray hover:text-arcade-magenta"
                        }`}
                        aria-label={isEn ? "Delete review" : "Eliminar reseña"}
                      >
                        <Trash2 className="h-3 w-3" />
                        {confirmDeleteId === rev.id ? (isEn ? "Confirm?" : "¿Confirmar?") : null}
                      </button>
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
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {[
                    { label: t.catGameplay, val: rev.gameplay, cls: "border-arcade-cyan/35 text-arcade-cyan" },
                    { label: t.catArtSound, val: rev.art_sound, cls: "border-arcade-magenta/35 text-arcade-magenta" },
                    { label: t.catDifficulty1cc, val: rev.difficulty_1cc, cls: "border-arcade-amber/35 text-arcade-amber" },
                    { label: t.catAddiction, val: rev.addiction, cls: "border-emerald-400/35 text-emerald-400" },
                  ].map((pill) => (
                    <span
                      key={pill.label}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 bg-carbon border font-mono text-[10px] tabular-nums rounded-none ${pill.cls}`}
                    >
                      <span className="text-muted-gray">{pill.label}</span>
                      <span className="font-bold">{pill.val}/5</span>
                    </span>
                  ))}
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
