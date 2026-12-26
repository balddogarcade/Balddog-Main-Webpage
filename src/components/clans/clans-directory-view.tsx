"use client";

import * as React from "react";
import { Loader2, Users } from "lucide-react";
import { MechaAvatar } from "@/components/clans/mecha-avatar";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { getExpansionDictionary } from "@/i18n/expansion";
import type { Locale } from "@/i18n/config";
import { formatClanTag, getMechaTier } from "@/lib/clans";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface ClanListRow {
  id: string;
  slug: string;
  name: string;
  tag: string;
  description: string;
  mecha_seed: string;
  mecha_name: string;
  accumulated_power: number;
}

export function ClansDirectoryView({ locale }: { locale: Locale }) {
  const t = getExpansionDictionary(locale).clans;
  const [clans, setClans] = React.useState<ClanListRow[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error } = await supabase
          .from("clans")
          .select("id, slug, name, tag, description, mecha_seed, mecha_name, accumulated_power")
          .order("accumulated_power", { ascending: false })
          .limit(50);
        if (!error && active && Array.isArray(data)) {
          setClans(data as ClanListRow[]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-pure-white">
            {t.title}
          </h2>
          <InfoTooltip title={t.tooltipTitle} content={t.tooltipBody} />
        </div>
        <span className="font-mono text-xs text-muted-gray inline-flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5 text-arcade-cyan" aria-hidden="true" />
          {clans.length} {locale === "en" ? "active guilds" : "clanes activos"} · max 50
        </span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 bg-carbon border border-charcoal">
          <Loader2 className="h-5 w-5 animate-spin text-arcade-cyan" aria-hidden="true" />
        </div>
      ) : clans.length === 0 ? (
        <div className="bg-carbon border border-charcoal p-10 text-center space-y-2">
          <div className="flex justify-center">
            <MechaAvatar seed="bald-dog-genesis" accumulatedPower={0} size={72} showTierBadge />
          </div>
          <p className="font-display text-base font-bold text-pure-white pt-2">
            {locale === "en"
              ? "No Mecha Clans founded yet"
              : "Aún no hay Clanes Mecha fundados"}
          </p>
          <p className="text-xs text-muted-gray max-w-md mx-auto">
            {locale === "en"
              ? "Earn 100 AP from verified 1CC runs, missions, or GOTW to found the very first guild on bald.dog ARCADE."
              : "Reúne 100 AP jugando 1CC, misiones o GOTW para fundar el primer clan en bald.dog ARCADE."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {clans.map((clan) => {
            const tier = getMechaTier(clan.accumulated_power);
            return (
              <article
                key={clan.id}
                className="bg-carbon border border-charcoal hover:border-steel p-4 flex items-center gap-4 rounded-none transition-colors"
              >
                <MechaAvatar
                  seed={clan.mecha_seed}
                  accumulatedPower={clan.accumulated_power}
                  size={56}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-arcade-cyan">
                      {formatClanTag(clan.tag)}
                    </span>
                    <span className="font-display text-sm font-bold text-pure-white truncate">
                      {clan.name}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-muted-gray truncate">
                    {clan.mecha_name} · {tier.code} {tier.name}
                  </p>
                  <p className="text-xs text-arcade-amber font-mono tabular-nums">
                    {Number(clan.accumulated_power).toLocaleString(locale === "en" ? "en-US" : "es-ES")} PWR
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
