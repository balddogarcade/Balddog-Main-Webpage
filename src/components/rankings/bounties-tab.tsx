"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import { BountyCard } from "@/components/bounties/bounty-card";
import { useAuth } from "@/components/auth/auth-context";
import type { Locale } from "@/i18n/config";
import { mergeUserBountyIds } from "@/lib/bounties-filter";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const FundBountyModal = dynamic(
  () => import("@/components/bounties/fund-bounty-modal").then((m) => m.FundBountyModal),
  { ssr: false }
);

interface BountyRow {
  id: string;
  bounty_type: "dethrone_rank1" | "target_score";
  target_score: number | null;
  total_pot: number;
  status: "active" | "settled" | "expired";
  expires_at: string;
  games: { title?: string; slug?: string } | null;
  bounty_contributions?: Array<{ count?: number }> | null;
}

export function BountiesTab({ locale = "es" }: { locale?: Locale }) {
  const isEn = locale === "en";
  const { user, openAuthModal } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [statusFilter, setStatusFilter] = React.useState<"active" | "settled" | "expired" | "mine">("active");
  const [items, setItems] = React.useState<BountyRow[]>([]);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [fundingTarget, setFundingTarget] = React.useState<{
    id: string;
    gameTitle: string;
    currentPotAp: number;
  } | null>(null);

  const userId = user?.id;
  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      if (statusFilter === "mine") {
        if (!userId) {
          setItems([]);
          return;
        }
        const [createdRes, contribRes] = await Promise.all([
          supabase.from("bounties").select("id").eq("creator_id", userId),
          supabase.from("bounty_contributions").select("bounty_id").eq("user_id", userId),
        ]);
        const myIds = mergeUserBountyIds(
          Array.isArray(createdRes.data) ? createdRes.data.map((r) => String(r.id)) : [],
          Array.isArray(contribRes.data) ? contribRes.data.map((r) => String(r.bounty_id)) : []
        );
        if (myIds.length === 0) {
          setItems([]);
          return;
        }
        const { data } = await supabase
          .from("bounties")
          .select("id, bounty_type, target_score, total_pot, status, expires_at, games(title, slug), bounty_contributions(count)")
          .in("id", myIds)
          .order("total_pot", { ascending: false })
          .limit(30);
        setItems(Array.isArray(data) ? (data as unknown as BountyRow[]) : []);
        return;
      }

      const { data } = await supabase
        .from("bounties")
        .select("id, bounty_type, target_score, total_pot, status, expires_at, games(title, slug), bounty_contributions(count)")
        .eq("status", statusFilter)
        .order("total_pot", { ascending: false })
        .limit(30);
      if (Array.isArray(data)) {
        setItems(data as unknown as BountyRow[]);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, userId]);

  React.useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const openFundModal = (bounty: BountyRow) => {
    if (!user) {
      openAuthModal("login", `fund_bounty_${bounty.id}`);
      return;
    }
    setFundingTarget({
      id: bounty.id,
      gameTitle: bounty.games?.title || "Arcade",
      currentPotAp: Number(bounty.total_pot),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex border border-charcoal bg-obsidian p-0.5 gap-0.5 flex-wrap">
          {(["active", "settled", "expired", "mine"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                if (st === "mine" && !user) {
                  openAuthModal("login", "my_bounties");
                  return;
                }
                setStatusFilter(st);
              }}
              className={`px-3 py-1 font-mono text-[11px] uppercase rounded-none cursor-pointer ${
                statusFilter === st
                  ? "bg-arcade-magenta text-pure-white font-bold"
                  : "text-muted-gray hover:text-pure-white"
              }`}
            >
              {st === "active"
                ? isEn ? "Active" : "Activos"
                : st === "settled"
                  ? isEn ? "Claimed" : "Reclamados"
                  : st === "expired"
                    ? isEn ? "Expired" : "Expirados"
                    : isEn ? "My Bounties" : "Mis Bounties"}
            </button>
          ))}
        </div>
        <span className="font-mono text-xs text-muted-gray tabular-nums">
          {items.length} {isEn ? "bounties" : "bounties"}
        </span>
      </div>

      {feedback && (
        <p className="text-xs font-mono text-arcade-amber">{feedback}</p>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 bg-carbon border border-charcoal">
          <Loader2 className="h-5 w-5 animate-spin text-arcade-magenta" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-carbon border border-charcoal p-8 text-center text-sm text-muted-gray">
          {statusFilter === "active"
            ? isEn
              ? "No active community bounties yet. Create the first one from any 1CC game page!"
              : "No hay bounties activos aún. ¡Crea el primero desde la ficha de cualquier juego 1CC!"
            : isEn
              ? "No bounties in this status yet."
              : "No hay bounties en este estado aún."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((b) => {
            const contributorsCount = Number(b.bounty_contributions?.[0]?.count ?? 1);
            return (
              <BountyCard
                key={b.id}
                gameTitle={b.games?.title || "Arcade"}
                bountyType={b.bounty_type}
                targetScore={b.target_score}
                totalPotAp={Number(b.total_pot)}
                contributorsCount={Math.max(1, contributorsCount)}
                expiresLabel={new Date(b.expires_at).toLocaleDateString(isEn ? "en-US" : "es-ES")}
                status={b.status}
                locale={locale}
                onFund={b.status === "active" ? () => openFundModal(b) : undefined}
              />
            );
          })}
        </div>
      )}

      {fundingTarget && (
        <FundBountyModal
          isOpen={Boolean(fundingTarget)}
          onClose={() => setFundingTarget(null)}
          bountyId={fundingTarget.id}
          gameTitle={fundingTarget.gameTitle}
          currentPotAp={fundingTarget.currentPotAp}
          locale={locale}
          onFunded={(addedAp) => {
            setFeedback(
              isEn
                ? `Added +${addedAp} AP to the pot!`
                : `¡Aportaste +${addedAp} AP al pozo!`
            );
            void load();
          }}
        />
      )}
    </div>
  );
}
