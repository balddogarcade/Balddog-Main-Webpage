"use client";

import * as React from "react";
import { Dices, Loader2, LogOut, UserPlus } from "lucide-react";
import { MechaAvatar } from "@/components/clans/mecha-avatar";
import { useAuth } from "@/components/auth/auth-context";
import type { Locale } from "@/i18n/config";
import { stripLocalePrefix } from "@/i18n/routing";
import { formatClanTag, getMechaTier } from "@/lib/clans";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface ClanDetail {
  id: string;
  slug: string;
  name: string;
  tag: string;
  description: string;
  mecha_seed: string;
  mecha_name: string;
  accumulated_power: number;
  leader_id: string;
}

export function ClanDetailView({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const { user, openAuthModal } = useAuth();
  const [slug, setSlug] = React.useState("");
  const [clan, setClan] = React.useState<ClanDetail | null>(null);
  const [memberCount, setMemberCount] = React.useState(0);
  const [isMember, setIsMember] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [msg, setMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const clean = stripLocalePrefix(window.location.pathname);
    const m = clean.match(/^\/clan\/([^/]+)/);
    void Promise.resolve().then(() => {
      if (m?.[1] && m[1] !== "_") setSlug(decodeURIComponent(m[1]));
      else setLoading(false);
    });
  }, []);

  const load = React.useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data } = await supabase
        .from("clans")
        .select("id, slug, name, tag, description, mecha_seed, mecha_name, accumulated_power, leader_id")
        .eq("slug", slug)
        .maybeSingle();
      if (!data) {
        setClan(null);
        return;
      }
      setClan(data as ClanDetail);
      const { data: members } = await supabase
        .from("clan_members")
        .select("user_id")
        .eq("clan_id", data.id);
      setMemberCount(Array.isArray(members) ? members.length : 0);
      setIsMember(Boolean(user?.id && members?.some((m) => m.user_id === user.id)));
    } finally {
      setLoading(false);
    }
  }, [slug, user?.id]);

  React.useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const handleJoin = async () => {
    if (!user) {
      openAuthModal("login", `join_clan_${slug}`);
      return;
    }
    if (!clan) return;
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.rpc("join_or_request_clan", { p_clan_id: clan.id });
    setMsg(error ? error.message : isEn ? "Welcome to the clan!" : "¡Bienvenido al clan!");
    await load();
  };

  const handleLeave = async () => {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.rpc("leave_clan");
    setMsg(error ? error.message : isEn ? "Left clan." : "Saliste del clan.");
    await load();
  };

  const handleRandomizeMecha = async () => {
    if (!clan) return;
    const newSeed = `mecha-${Math.random().toString(36).slice(2, 8)}`;
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.rpc("update_clan_mecha", {
      p_clan_id: clan.id,
      p_mecha_seed: newSeed,
      p_mecha_name: clan.mecha_name,
    });
    if (!error) await load();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 bg-carbon border border-charcoal">
        <Loader2 className="h-5 w-5 animate-spin text-arcade-cyan" />
      </div>
    );
  }

  if (!clan) {
    return (
      <div className="bg-carbon border border-charcoal p-8 text-center text-sm text-muted-gray">
        {isEn ? "Clan not found." : "Clan no encontrado."}
      </div>
    );
  }

  const tier = getMechaTier(clan.accumulated_power);
  const isLeader = user?.id === clan.leader_id;

  return (
    <div className="space-y-6">
      <div className="bg-carbon border border-charcoal p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <div className="flex flex-col items-center gap-2">
          <MechaAvatar seed={clan.mecha_seed} accumulatedPower={clan.accumulated_power} size={96} showTierBadge />
          {isLeader && (
            <button
              type="button"
              onClick={() => void handleRandomizeMecha()}
              className="inline-flex items-center gap-1 text-[11px] font-mono text-arcade-cyan hover:text-pure-white cursor-pointer"
            >
              <Dices className="h-3.5 w-3.5" />
              {isEn ? "Customize Voxel-Bot" : "Cambiar Voxel-Bot"}
            </button>
          )}
        </div>
        <div className="flex-1 space-y-2 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
            <span className="font-mono text-sm font-bold text-arcade-cyan">{formatClanTag(clan.tag)}</span>
            <h1 className="font-display text-2xl font-bold text-pure-white">{clan.name}</h1>
          </div>
          <p className="text-xs font-mono text-muted-gray">
            {clan.mecha_name} · {tier.code} {tier.name} · {memberCount}/50 {isEn ? "members" : "miembros"}
          </p>
          {clan.description && <p className="text-sm text-silver-gray max-w-xl">{clan.description}</p>}
          <p className="font-mono text-sm text-arcade-amber font-bold tabular-nums">
            {Number(clan.accumulated_power).toLocaleString(isEn ? "en-US" : "es-ES")} PWR
          </p>
          <div className="pt-2 flex items-center justify-center sm:justify-start gap-2">
            {!isMember ? (
              <button
                type="button"
                onClick={() => void handleJoin()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-arcade-cyan text-pure-black font-display text-xs font-bold uppercase rounded-none cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {isEn ? "Join Clan" : "Unirse al Clan"}
              </button>
            ) : !isLeader ? (
              <button
                type="button"
                onClick={() => void handleLeave()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-obsidian border border-charcoal hover:border-arcade-magenta text-arcade-magenta font-mono text-xs uppercase rounded-none cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                {isEn ? "Leave Clan" : "Salir"}
              </button>
            ) : null}
          </div>
          {msg && <p className="text-xs font-mono text-arcade-amber pt-1">{msg}</p>}
        </div>
      </div>
    </div>
  );
}
