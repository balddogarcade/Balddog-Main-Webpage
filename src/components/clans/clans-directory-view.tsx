"use client";

import * as React from "react";
import Link from "next/link";
import { Dices, Loader2, Plus, Search, Users, X } from "lucide-react";
import { MechaAvatar } from "@/components/clans/mecha-avatar";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { useAuth } from "@/components/auth/auth-context";
import { getExpansionDictionary } from "@/i18n/expansion";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { formatClanTag, getMechaTier, isValidClanTag } from "@/lib/clans";
import { dispatchCommunityEvent } from "@/lib/community-events";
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
  join_policy?: "open" | "approval";
}

export function ClansDirectoryView({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const t = getExpansionDictionary(locale).clans;
  const { user, openAuthModal } = useAuth();
  const [clans, setClans] = React.useState<ClanListRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [policyFilter, setPolicyFilter] = React.useState<"all" | "open" | "approval">("all");

  const [name, setName] = React.useState("");
  const [tag, setTag] = React.useState("");
  const [desc, setDesc] = React.useState("");
  const [mechaName, setMechaName] = React.useState("RX-01 Calvo");
  const [mechaSeed, setMechaSeed] = React.useState("balddog-prime");
  const [joinPolicy, setJoinPolicy] = React.useState<"open" | "approval">("open");
  const [submitting, setSubmitting] = React.useState(false);
  const [formMsg, setFormMsg] = React.useState<string | null>(null);

  const loadClans = React.useCallback(async () => {
    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("clans")
        .select("id, slug, name, tag, description, mecha_seed, mecha_name, accumulated_power, join_policy")
        .order("accumulated_power", { ascending: false })
        .limit(50);
      if (!error && Array.isArray(data)) {
        setClans(data as ClanListRow[]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void Promise.resolve().then(() => loadClans());
  }, [loadClans]);

  const handleOpenCreate = () => {
    if (!user) {
      openAuthModal("login", "create_clan");
      return;
    }
    setFormMsg(null);
    setCreateOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);
    if (!isValidClanTag(tag)) {
      setFormMsg(
        isEn
          ? "TAG must be 2–4 alphanumeric characters."
          : "El TAG debe tener entre 2 y 4 caracteres alfanuméricos."
      );
      return;
    }
    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data: createdClan, error } = await supabase.rpc("create_clan", {
        p_name: name.trim(),
        p_tag: tag.trim().toUpperCase(),
        p_description: desc.trim(),
        p_mecha_seed: mechaSeed.trim(),
        p_mecha_name: mechaName.trim(),
        p_join_policy: joinPolicy,
      });
      if (!error) {
        const slug = String((createdClan as { slug?: string } | null)?.slug ?? "");
        dispatchCommunityEvent({
          type: "clan_created",
          title: `New Mecha Clan: [${tag.trim().toUpperCase()}] ${name.trim()}`,
          description: `Mecha unit **${mechaName.trim()}** has entered the hangar!`,
          url: slug ? `https://bald.dog/en/clan/${encodeURIComponent(slug)}/` : "https://bald.dog/en/clans/",
        });
      }
      if (error) {
        setFormMsg(
          error.message.includes("INSUFFICIENT_AP")
            ? isEn
              ? "You need 100 AP to found a clan."
              : "Necesitas 100 AP para fundar un clan."
            : error.message
        );
        return;
      }
      setCreateOpen(false);
      setName("");
      setTag("");
      setDesc("");
      await loadClans();
    } finally {
      setSubmitting(false);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredClans = React.useMemo(
    () =>
      clans.filter((clan) => {
        if (policyFilter !== "all" && (clan.join_policy ?? "open") !== policyFilter) {
          return false;
        }
        if (!normalizedQuery) return true;
        return (
          clan.name.toLowerCase().includes(normalizedQuery) ||
          clan.tag.toLowerCase().includes(normalizedQuery) ||
          clan.mecha_name.toLowerCase().includes(normalizedQuery)
        );
      }),
    [clans, policyFilter, normalizedQuery]
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-pure-white">
            {t.title}
          </h2>
          <InfoTooltip title={t.tooltipTitle} content={t.tooltipBody} />
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-mono text-xs text-muted-gray inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-arcade-cyan" aria-hidden="true" />
            {clans.length} {isEn ? "guilds" : "clanes"} · max 50
          </span>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-arcade-cyan text-pure-black font-display text-xs font-bold uppercase tracking-wider hover:opacity-90 rounded-none cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {t.createButton} (100 AP)
          </button>
        </div>
      </div>

      {clans.length > 0 && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-carbon border border-charcoal p-3">
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-gray"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isEn
                  ? "Search by clan name or [TAG]..."
                  : "Buscar por nombre de clan o [TAG]..."
              }
              aria-label={isEn ? "Search clans" : "Buscar clanes"}
              className="w-full bg-obsidian border border-charcoal focus:border-arcade-cyan pl-8 pr-3 py-1.5 text-xs font-mono text-pure-white rounded-none focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: "all", labelEs: "Todos", labelEn: "All" },
                { id: "open", labelEs: "Abiertos", labelEn: "Open" },
                { id: "approval", labelEs: "Por aprobación", labelEn: "Approval" },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setPolicyFilter(pill.id)}
                className={`px-2.5 py-1 border font-mono text-[10px] uppercase rounded-none cursor-pointer ${
                  policyFilter === pill.id
                    ? "border-arcade-cyan bg-arcade-cyan/15 text-arcade-cyan font-bold"
                    : "border-charcoal bg-obsidian text-muted-gray hover:text-pure-white"
                }`}
              >
                {isEn ? pill.labelEn : pill.labelEs}
              </button>
            ))}
            <span className="font-mono text-[10px] text-muted-gray tabular-nums pl-1">
              {filteredClans.length}/{clans.length}
            </span>
          </div>
        </div>
      )}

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
            {isEn ? "No Mecha Clans founded yet" : "Aún no hay Clanes Mecha fundados"}
          </p>
          <p className="text-xs text-muted-gray max-w-md mx-auto">
            {isEn
              ? "Earn 100 AP from verified 1CC runs, missions, or GOTW to found the first guild on bald.dog ARCADE."
              : "Reúne 100 AP jugando 1CC, misiones o GOTW para fundar el primer clan en bald.dog ARCADE."}
          </p>
        </div>
      ) : filteredClans.length === 0 ? (
        <div className="bg-carbon border border-charcoal p-8 text-center space-y-3">
          <p className="text-xs font-mono text-muted-gray">
            {isEn
              ? "No clans match your search or filter."
              : "Ningún clan coincide con tu búsqueda o filtro."}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setPolicyFilter("all");
            }}
            className="px-3 py-1 bg-obsidian border border-steel hover:border-arcade-cyan text-xs font-mono text-pure-white uppercase rounded-none cursor-pointer"
          >
            {isEn ? "Clear filters" : "Limpiar filtros"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredClans.map((clan) => {
            const tier = getMechaTier(clan.accumulated_power);
            return (
              <Link
                key={clan.id}
                href={localizePath(`/clan/${encodeURIComponent(clan.slug)}`, locale)}
                className="bg-carbon border border-charcoal hover:border-arcade-cyan p-4 flex items-center gap-4 rounded-none transition-colors"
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
                    {Number(clan.accumulated_power).toLocaleString(isEn ? "en-US" : "es-ES")} PWR
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-obsidian/85 p-4">
          <form
            onSubmit={(e) => void handleCreateSubmit(e)}
            className="w-full max-w-md bg-carbon border border-steel p-5 space-y-4 rounded-none"
          >
            <div className="flex items-center justify-between border-b border-charcoal pb-3">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
                {t.createButton} · 100 AP
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-muted-gray hover:text-pure-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-4 bg-obsidian border border-charcoal p-3">
              <MechaAvatar seed={mechaSeed} size={56} />
              <div className="flex-1 space-y-2">
                <input
                  value={mechaName}
                  onChange={(e) => setMechaName(e.target.value)}
                  maxLength={40}
                  placeholder="RX-01 Calvo"
                  className="w-full bg-carbon border border-charcoal px-2.5 py-1.5 text-xs text-pure-white rounded-none"
                />
                <button
                  type="button"
                  onClick={() => setMechaSeed(`mecha-${Math.random().toString(36).slice(2, 8)}`)}
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-arcade-cyan hover:text-pure-white cursor-pointer"
                >
                  <Dices className="h-3.5 w-3.5" />
                  {isEn ? "Randomize Voxel-Bot" : "Aleatorizar Voxel-Bot"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                required
                minLength={3}
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isEn ? "Clan name" : "Nombre del clan"}
                className="col-span-2 bg-obsidian border border-charcoal px-3 py-2 text-xs text-pure-white rounded-none"
              />
              <input
                required
                minLength={2}
                maxLength={4}
                value={tag}
                onChange={(e) => setTag(e.target.value.toUpperCase())}
                placeholder="TAG"
                className="bg-obsidian border border-charcoal px-3 py-2 text-xs font-mono uppercase text-arcade-cyan rounded-none"
              />
            </div>

            <textarea
              maxLength={300}
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder={isEn ? "Short motto / description" : "Lema o descripción corta"}
              className="w-full bg-obsidian border border-charcoal px-3 py-2 text-xs text-pure-white rounded-none"
            />

            <div className="grid grid-cols-2 gap-2">
              {(["open", "approval"] as const).map((policy) => (
                <button
                  key={policy}
                  type="button"
                  onClick={() => setJoinPolicy(policy)}
                  className={`px-3 py-2 border font-mono text-[10px] uppercase rounded-none cursor-pointer ${
                    joinPolicy === policy
                      ? "bg-arcade-cyan/20 border-arcade-cyan text-arcade-cyan font-bold"
                      : "bg-obsidian border-charcoal text-muted-gray hover:border-steel"
                  }`}
                >
                  {policy === "open"
                    ? isEn ? "Open Join" : "Ingreso Abierto"
                    : isEn ? "Approval Only" : "Por Aprobación"}
                </button>
              ))}
            </div>

            {formMsg && (
              <p className="text-xs font-mono text-arcade-magenta">{formMsg}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-arcade-cyan text-pure-black font-display text-xs font-bold uppercase tracking-wider hover:opacity-90 rounded-none disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "..." : isEn ? "Found Clan (Burns 100 AP)" : "Fundar Clan (Quema 100 AP)"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
