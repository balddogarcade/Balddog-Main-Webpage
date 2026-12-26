"use client";

import * as React from "react";
import { Coins, Loader2, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import type { Locale } from "@/i18n/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export interface FundBountyModalProps {
  isOpen: boolean;
  onClose: () => void;
  bountyId: string;
  gameTitle: string;
  currentPotAp: number;
  locale?: Locale;
  onFunded?: (addedAp: number) => void;
}

const FUND_PRESETS = [25, 50, 100];

export function FundBountyModal({
  isOpen,
  onClose,
  bountyId,
  gameTitle,
  currentPotAp,
  locale = "es",
  onFunded,
}: FundBountyModalProps) {
  const isEn = locale === "en";
  const { user, openAuthModal } = useAuth();
  const [amountAp, setAmountAp] = React.useState(25);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login", `fund_bounty_${bountyId}`);
      return;
    }
    setErrorMsg(null);
    if (!Number.isFinite(amountAp) || amountAp < 25) {
      setErrorMsg(isEn ? "Minimum contribution is 25 AP." : "El aporte mínimo es 25 AP.");
      return;
    }
    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.rpc("fund_bounty", {
        p_bounty_id: bountyId,
        p_amount_ap: Math.floor(amountAp),
      });
      if (error) {
        setErrorMsg(
          error.message.includes("INSUFFICIENT_AP")
            ? isEn ? "Insufficient AP balance." : "Saldo de AP insuficiente."
            : error.message
        );
        return;
      }
      onFunded?.(Math.floor(amountAp));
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
      aria-label={isEn ? "Fund Bounty" : "Aportar al Pozo"}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-sm bg-carbon border border-arcade-magenta/60 p-5 space-y-4 rounded-none"
      >
        <div className="flex items-start justify-between gap-2 border-b border-charcoal pb-3">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-arcade-magenta font-bold">
              {isEn ? "ADD TO POT" : "APORTAR AL POZO"}
            </span>
            <h3 className="font-display text-base font-bold text-pure-white">{gameTitle}</h3>
            <p className="font-mono text-[11px] text-arcade-amber tabular-nums mt-0.5">
              {isEn ? "Current pot" : "Pozo actual"}: {currentPotAp.toLocaleString(isEn ? "en-US" : "es-ES")} AP
            </p>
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

        <div className="grid grid-cols-3 gap-2">
          {FUND_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setAmountAp(preset)}
              className={`py-2 border font-mono text-xs tabular-nums rounded-none cursor-pointer ${
                amountAp === preset
                  ? "bg-arcade-amber text-pure-black border-arcade-amber font-bold"
                  : "bg-obsidian border-charcoal text-silver-gray hover:border-steel"
              }`}
            >
              +{preset} AP
            </button>
          ))}
        </div>

        <input
          type="number"
          min={25}
          step={5}
          value={amountAp}
          onChange={(e) => setAmountAp(Number(e.target.value))}
          className="w-full bg-obsidian border border-charcoal px-3 py-2 font-mono text-xs text-pure-white rounded-none tabular-nums"
        />

        {errorMsg && <p className="text-xs font-mono text-arcade-magenta">{errorMsg}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-arcade-magenta text-pure-white font-display text-xs font-bold uppercase tracking-wider hover:opacity-90 disabled:opacity-50 rounded-none cursor-pointer"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Coins className="h-4 w-4" />}
          {isEn ? `Contribute +${amountAp || 0} AP` : `Aportar +${amountAp || 0} AP`}
        </button>
      </form>
    </div>
  );
}
