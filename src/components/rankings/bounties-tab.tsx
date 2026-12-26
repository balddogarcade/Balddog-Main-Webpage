"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { BountyCard } from "@/components/bounties/bounty-card";
import { useAuth } from "@/components/auth/auth-context";
import type { Locale } from "@/i18n/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface BountyRow {
  id: string;
  bounty_type: "dethrone_rank1" | "target_score";
  target_score: number | null;
  total_pot: number;
  status: "active" | "settled" | "expired";
  expires_at: string;
  games: { title?: string } | null;
}

export function BountiesTab({ locale = "es" }: { locale?: Locale }) {
  const isEn = locale === "en";
  const { user, openAuthModal } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [items, setItems] = React.useState<BountyRow[]>([]);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data } = await supabase
        .from("bounties")
        .select("id, bounty_type, target_score, total_pot, status, expires_at, games(title)")
        .order("total_pot", { ascending: false })
        .limit(30);
      if (Array.isArray(data)) {
        setItems(data as unknown as BountyRow[]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const handleFund = async (bountyId: string) => {
    if (!user) {
      openAuthModal("login", `fund_bounty_${bountyId}`);
      return;
    }
    setFeedback(null);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.rpc("fund_bounty", {
      p_bounty_id: bountyId,
      p_amount_ap: 25,
    });
    if (error) {
      setFeedback(
        error.message.includes("INSUFFICIENT_AP")
          ? isEn ? "Insufficient AP balance (25 AP min)." : "Saldo insuficiente (mín. 25 AP)."
          : error.message
      );
      return;
    }
    setFeedback(isEn ? "Added +25 AP to pot!" : "¡Aportaste +25 AP al pozo!");
    await load();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 bg-carbon border border-charcoal">
        <Loader2 className="h-5 w-5 animate-spin text-arcade-magenta" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <p className="text-xs font-mono text-arcade-amber">{feedback}</p>
      )}
      {items.length === 0 ? (
        <div className="bg-carbon border border-charcoal p-8 text-center text-sm text-muted-gray">
          {isEn
            ? "No active community bounties yet. Create the first one from any 1CC game page!"
            : "No hay bounties activos aún. ¡Crea el primero desde la ficha de cualquier juego 1CC!"}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((b) => (
            <BountyCard
              key={b.id}
              gameTitle={b.games?.title || "Arcade"}
              bountyType={b.bounty_type}
              targetScore={b.target_score}
              totalPotAp={Number(b.total_pot)}
              contributorsCount={1}
              expiresLabel={new Date(b.expires_at).toLocaleDateString(isEn ? "en-US" : "es-ES")}
              status={b.status}
              locale={locale}
              onFund={b.status === "active" ? () => void handleFund(b.id) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
