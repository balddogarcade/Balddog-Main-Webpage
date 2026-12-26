"use client";

import * as React from "react";
import { Coins, Crosshair, Loader2, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { dispatchCommunityEvent } from "@/lib/community-events";
import type { Locale } from "@/i18n/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export interface CreateBountyModalProps {
  isOpen: boolean;
  onClose: () => void;
  gameId: string;
  gameTitle: string;
  gameSlug: string;
  locale?: Locale;
  onCreated?: (bountyId: string, amountAp: number, bountyType: "dethrone_rank1" | "target_score") => void;
}

const POT_PRESETS = [50, 100, 250];
const DURATION_OPTIONS = [7, 14, 30];

export function CreateBountyModal({
  isOpen,
  onClose,
  gameId,
  gameTitle,
  locale = "es",
  onCreated,
}: CreateBountyModalProps) {
  const isEn = locale === "en";
  const { user, openAuthModal } = useAuth();
  const [bountyType, setBountyType] = React.useState<"dethrone_rank1" | "target_score">("dethrone_rank1");
  const [targetScore, setTargetScore] = React.useState("100000");
  const [amountAp, setAmountAp] = React.useState(50);
  const [durationDays, setDurationDays] = React.useState(14);
  const [balanceAp, setBalanceAp] = React.useState<number | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!isOpen || !user?.id) return;
    let active = true;
    const supabase = getSupabaseBrowserClient();
    supabase
      .from("user_point_balances")
      .select("available_balance")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(
        ({ data }) => {
          if (active) setBalanceAp(Number(data?.available_balance ?? 0));
        },
        () => {
          if (active) setBalanceAp(null);
        }
      );
    return () => {
      active = false;
    };
  }, [isOpen, user?.id]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login", `create_bounty_${gameId}`);
      return;
    }
    setErrorMsg(null);
    if (!Number.isFinite(amountAp) || amountAp < 50) {
      setErrorMsg(isEn ? "Minimum pot is 50 AP." : "El pozo mínimo es de 50 AP.");
      return;
    }
    const parsedTarget = bountyType === "target_score" ? Math.floor(Number(targetScore)) : null;
    if (bountyType === "target_score" && (!parsedTarget || parsedTarget <= 0)) {
      setErrorMsg(isEn ? "Enter a valid positive target score." : "Ingresa un puntaje objetivo válido.");
      return;
    }
    if (balanceAp !== null && amountAp > balanceAp) {
      setErrorMsg(isEn ? "Insufficient AP balance." : "Saldo de AP insuficiente.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase.rpc("create_bounty", {
        p_game_id: gameId,
        p_bounty_type: bountyType,
        p_target_score: parsedTarget,
        p_amount_ap: Math.floor(amountAp),
        p_duration_days: durationDays,
      });
      if (error) {
        setErrorMsg(
          error.message.includes("INSUFFICIENT_AP")
            ? isEn ? "Insufficient AP balance." : "Saldo de AP insuficiente."
            : error.message
        );
        return;
      }
      const createdId = String((data as { bounty_id?: string } | null)?.bounty_id ?? "");
      dispatchCommunityEvent({
        type: "bounty_created",
        title: `New Bounty: ${gameTitle} (${Math.floor(amountAp)} AP)`,
        description:
          bountyType === "dethrone_rank1"
            ? `Objective: Dethrone the current #1 verified 1CC record.`
            : `Objective: Reach ${Number(parsedTarget ?? 0).toLocaleString("en-US")} pts (1CC).`,
        url: `https://bald.dog/en/bounties/`,
      });
      onCreated?.(createdId, Math.floor(amountAp), bountyType);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-obsidian/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? "Create Community Bounty" : "Crear Bounty Comunitario"}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-md bg-carbon border border-arcade-magenta/60 p-5 space-y-4 rounded-none"
      >
        <div className="flex items-start justify-between gap-2 border-b border-charcoal pb-3">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-arcade-magenta">
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              {isEn ? "NEW BOUNTY" : "NUEVO BOUNTY"}
            </span>
            <h3 className="font-display text-base font-bold text-pure-white mt-0.5">
              {gameTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-gray hover:text-pure-white cursor-pointer"
            aria-label={isEn ? "Close" : "Cerrar"}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="block font-mono text-[10px] uppercase text-muted-gray">
            {isEn ? "Objective type" : "Tipo de objetivo"}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(["dethrone_rank1", "target_score"] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setBountyType(type)}
                className={`px-3 py-2 border font-mono text-[11px] uppercase rounded-none cursor-pointer ${
                  bountyType === type
                    ? "bg-arcade-magenta/20 border-arcade-magenta text-pure-white font-bold"
                    : "bg-obsidian border-charcoal text-muted-gray hover:border-steel"
                }`}
              >
                {type === "dethrone_rank1"
                  ? isEn ? "Dethrone #1" : "Destronar #1"
                  : isEn ? "Target Score" : "Puntaje Objetivo"}
              </button>
            ))}
          </div>
        </div>

        {bountyType === "target_score" && (
          <div className="space-y-1">
            <label className="block font-mono text-[10px] uppercase text-muted-gray">
              {isEn ? "Target 1CC score" : "Puntaje objetivo 1CC"}
            </label>
            <input
              type="number"
              min={1}
              required
              value={targetScore}
              onChange={(e) => setTargetScore(e.target.value)}
              className="w-full bg-obsidian border border-charcoal px-3 py-2 font-mono text-xs text-pure-white rounded-none tabular-nums"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase">
            <span className="text-muted-gray">{isEn ? "Initial pot (min 50 AP)" : "Pozo inicial (mín. 50 AP)"}</span>
            {balanceAp !== null && (
              <span className="text-arcade-amber tabular-nums">
                {isEn ? "Balance" : "Saldo"}: {balanceAp.toLocaleString(isEn ? "en-US" : "es-ES")} AP
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {POT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmountAp(preset)}
                className={`py-1.5 border font-mono text-xs tabular-nums rounded-none cursor-pointer ${
                  amountAp === preset
                    ? "bg-arcade-amber text-pure-black border-arcade-amber font-bold"
                    : "bg-obsidian border-charcoal text-silver-gray hover:border-steel"
                }`}
              >
                {preset} AP
              </button>
            ))}
          </div>
          <input
            type="number"
            min={50}
            step={5}
            value={amountAp}
            onChange={(e) => setAmountAp(Number(e.target.value))}
            className="w-full bg-obsidian border border-charcoal px-3 py-2 font-mono text-xs text-pure-white rounded-none tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block font-mono text-[10px] uppercase text-muted-gray">
            {isEn ? "Duration" : "Duración"}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {DURATION_OPTIONS.map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setDurationDays(days)}
                className={`py-1.5 border font-mono text-xs rounded-none cursor-pointer ${
                  durationDays === days
                    ? "bg-pure-white text-pure-black border-pure-white font-bold"
                    : "bg-obsidian border-charcoal text-silver-gray hover:border-steel"
                }`}
              >
                {days}d
              </button>
            ))}
          </div>
        </div>

        <p className="text-[11px] font-mono text-muted-gray leading-relaxed">
          {isEn
            ? "Winner receives 95% of the pot (5% burned). If nobody claims it before expiration, 100% is refunded."
            : "El ganador recibe el 95% del pozo (5% se quema). Si expira sin ganador, se reembolsa el 100%."}
        </p>

        {errorMsg && <p className="text-xs font-mono text-arcade-magenta">{errorMsg}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-arcade-magenta text-pure-white font-display text-xs font-bold uppercase tracking-wider hover:opacity-90 disabled:opacity-50 rounded-none cursor-pointer"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Coins className="h-4 w-4" />}
          {isEn ? `Lock ${amountAp || 0} AP Bounty` : `Bloquear ${amountAp || 0} AP en Escrow`}
        </button>
      </form>
    </div>
  );
}
