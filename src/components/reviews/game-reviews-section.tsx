"use client";

import * as React from "react";
import { ShieldCheck, Star } from "lucide-react";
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
  const t = getExpansionDictionary(locale).reviews;
  const [reviews, setReviews] = React.useState<ReviewRow[]>([]);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    async function load() {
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
      if (!error && active && Array.isArray(data)) {
        setReviews(data as ReviewRow[]);
      }
      if (active) setLoaded(true);
    }
    void load();
    return () => {
      active = false;
    };
  }, [gameId]);

  if (!loaded) return null;

  return (
    <section className="bg-carbon border border-charcoal p-5 space-y-4 rounded-none">
      <div className="flex items-center justify-between gap-2 border-b border-charcoal pb-3">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
          {t.title} ({reviews.length})
        </h2>
        <span className="font-mono text-[11px] text-muted-gray">
          {t.playRequiredHint}
        </span>
      </div>

      {reviews.length === 0 ? (
        <p className="text-xs text-muted-gray">
          {locale === "en"
            ? "No reviews yet for this title."
            : "Aún no hay reseñas para este juego."}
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
                  {rev.has_verified_1cc && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 font-mono text-[10px] uppercase">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      {t.verified1ccBadge}
                    </span>
                  )}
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
