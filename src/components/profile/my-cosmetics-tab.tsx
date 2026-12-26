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
}: {
  userId: string;
  locale?: Locale;
}) {
  const t = getExpansionDictionary(locale).cosmetics;
  const [items, setItems] = React.useState<CosmeticItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const supabase = getSupabaseBrowserClient();
        const [catalogRes, ownedRes] = await Promise.all([
          supabase
            .from("cosmetics_catalog")
            .select("id, slot, label_es, label_en, unlock_type, ap_cost")
            .order("slot", { ascending: true }),
          supabase
            .from("user_cosmetics")
            .select("cosmetic_id, equipped")
            .eq("user_id", userId),
        ]);

        if (!active) return;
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
                unlocked,
                equipped: ownedMap.get(id) ?? false,
              };
            })
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h2 className="font-display text-lg font-bold uppercase tracking-wider text-pure-white">
          {t.title}
        </h2>
        <InfoTooltip title={t.tooltipTitle} content={t.tooltipBody} />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12 bg-carbon border border-charcoal">
          <Loader2 className="h-5 w-5 animate-spin text-muted-gray" aria-hidden="true" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((item) => (
            <CosmeticCard key={item.id} item={item} locale={locale} />
          ))}
        </div>
      )}
    </div>
  );
}
