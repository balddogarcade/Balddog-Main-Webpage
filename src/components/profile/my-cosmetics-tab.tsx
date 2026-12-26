"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import {
  CosmeticCard,
  type CosmeticItem,
} from "@/components/profile/profile-cosmetics";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { getExpansionDictionary } from "@/i18n/expansion";
import type { Locale } from "@/i18n/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function MyCosmeticsTab({
  userId,
  locale = "es",
  onCosmeticChanged,
}: {
  userId: string;
  locale?: Locale;
  onCosmeticChanged?: () => void;
}) {
  const isEn = locale === "en";
  const t = getExpansionDictionary(locale).cosmetics;
  const [items, setItems] = React.useState<CosmeticItem[]>([]);
  const [slotFilter, setSlotFilter] = React.useState<"all" | CosmeticItem["slot"]>("all");
  const [loading, setLoading] = React.useState(true);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const [catalogRes, ownedRes] = await Promise.all([
        supabase
          .from("cosmetics_catalog")
          .select("id, slot, label_es, label_en, unlock_type, ap_cost, css_token")
          .order("slot", { ascending: true }),
        supabase
          .from("user_cosmetics")
          .select("cosmetic_id, equipped")
          .eq("user_id", userId),
      ]);

      const ownedMap = new Map<string, boolean>();
      if (!ownedRes.error && Array.isArray(ownedRes.data)) {
        for (const row of ownedRes.data) {
          ownedMap.set(String(row.cosmetic_id), Boolean(row.equipped));
        }
      }
      if (!catalogRes.error && Array.isArray(catalogRes.data)) {
        setItems(
          catalogRes.data.map((row) => {
            const id = String(row.id);
            const unlocked = ownedMap.has(id);
            return {
              id,
              slot: row.slot as CosmeticItem["slot"],
              labelEs: String(row.label_es),
              labelEn: String(row.label_en),
              unlockType: row.unlock_type as CosmeticItem["unlockType"],
              apCost: Number(row.ap_cost ?? 0),
              cssToken: row.css_token ? String(row.css_token) : null,
              unlocked,
              equipped: ownedMap.get(id) ?? false,
            };
          })
        );
      }
    } finally {
      setLoading(false);
    }
  }, [userId]);

  React.useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const handleAction = async (item: CosmeticItem) => {
    setFeedback(null);
    const supabase = getSupabaseBrowserClient();
    if (!item.unlocked) {
      const { error } = await supabase.rpc("unlock_cosmetic", {
        p_cosmetic_id: item.id,
      });
      if (error) {
        setFeedback(
          error.message.includes("INSUFFICIENT_AP")
            ? isEn ? "Insufficient Arcade Points." : "Arcade Points insuficientes."
            : error.message.includes("MILESTONE_NOT_REACHED")
              ? isEn ? "Milestone not reached yet." : "Aún no alcanzas el hito requerido."
              : error.message
        );
        return;
      }
      setFeedback(isEn ? "Cosmetic unlocked!" : "¡Cosmético desbloqueado!");
      await load();
      return;
    }

    const { error } = await supabase.rpc("equip_cosmetic", {
      p_cosmetic_id: item.id,
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setFeedback(isEn ? "Cosmetic equipped!" : "¡Cosmético equipado!");
    await load();
    onCosmeticChanged?.();
  };

  const handleUnequip = async (slot: CosmeticItem["slot"]) => {
    setFeedback(null);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.rpc("unequip_cosmetic", { p_slot: slot });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setFeedback(isEn ? "Cosmetic removed." : "Cosmético desequipado.");
    await load();
    onCosmeticChanged?.();
  };

  const visibleItems =
    slotFilter === "all" ? items : items.filter((item) => item.slot === slotFilter);

  const slotTabs: Array<{ id: "all" | CosmeticItem["slot"]; labelEs: string; labelEn: string }> = [
    { id: "all", labelEs: "Todos", labelEn: "All" },
    { id: "avatar_frame", labelEs: "Marcos", labelEn: "Frames" },
    { id: "profile_title", labelEs: "Títulos", labelEn: "Titles" },
    { id: "profile_banner", labelEs: "Banners", labelEn: "Banners" },
    { id: "profile_theme", labelEs: "Temas", labelEn: "Themes" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-pure-white">
            {t.title}
          </h2>
          <InfoTooltip title={t.tooltipTitle} content={t.tooltipBody} />
        </div>
        <div className="inline-flex border border-charcoal bg-obsidian p-0.5 gap-0.5 flex-wrap">
          {slotTabs.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setSlotFilter(st.id)}
              className={`px-2.5 py-1 font-mono text-[10px] uppercase rounded-none cursor-pointer ${
                slotFilter === st.id
                  ? "bg-arcade-amber text-pure-black font-bold"
                  : "text-muted-gray hover:text-pure-white"
              }`}
            >
              {isEn ? st.labelEn : st.labelEs}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="bg-carbon border border-arcade-amber/50 px-3.5 py-2 text-xs font-mono text-arcade-amber">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 bg-carbon border border-charcoal">
          <Loader2 className="h-5 w-5 animate-spin text-muted-gray" aria-hidden="true" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleItems.map((item) => (
            <CosmeticCard
              key={item.id}
              item={item}
              locale={locale}
              onAction={() => void handleAction(item)}
              onUnequip={item.equipped ? () => void handleUnequip(item.slot) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
