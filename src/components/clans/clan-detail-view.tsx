"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  Crown,
  Dices,
  Download,
  Loader2,
  LogOut,
  Pencil,
  Shield,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { MechaAvatar } from "@/components/clans/mecha-avatar";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { useAuth } from "@/components/auth/auth-context";
import type { Locale } from "@/i18n/config";
import { localizePath, stripLocalePrefix } from "@/i18n/routing";
import {
  formatClanTag,
  generateRandomMechaSeed,
  getMechaTier,
  sanitizeMechaSeed,
} from "@/lib/clans";
import { downloadShareCardPng } from "@/lib/share-card-png";
import { trackMissionEvent } from "@/lib/mission-events";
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
  join_policy?: "open" | "approval";
}

interface ClanMemberRow {
  user_id: string;
  role: "leader" | "officer" | "member";
  joined_at: string;
  contributed_power?: number;
  profiles?: { username?: string; avatar_seed?: string | null } | null;
}

interface ClanJoinRequestRow {
  id: string;
  user_id: string;
  created_at: string;
  profiles?: { username?: string; avatar_seed?: string | null } | null;
}

export function ClanDetailView({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const { user, openAuthModal } = useAuth();
  const [slug, setSlug] = React.useState("");
  const [clan, setClan] = React.useState<ClanDetail | null>(null);
  const [members, setMembers] = React.useState<ClanMemberRow[]>([]);
  const [requests, setRequests] = React.useState<ClanJoinRequestRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [renameOpen, setRenameOpen] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newTag, setNewTag] = React.useState("");
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [editDesc, setEditDesc] = React.useState("");
  const [editMechaName, setEditMechaName] = React.useState("");
  const [editMechaSeed, setEditMechaSeed] = React.useState("");
  const [editPolicy, setEditPolicy] = React.useState<"open" | "approval">("open");
  const [confirmDisband, setConfirmDisband] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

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
        .select("id, slug, name, tag, description, mecha_seed, mecha_name, accumulated_power, leader_id, join_policy")
        .eq("slug", slug)
        .maybeSingle();
      if (!data) {
        setClan(null);
        setMembers([]);
        setRequests([]);
        return;
      }
      const detail = data as ClanDetail;
      setClan(detail);
      setNewName(detail.name);
      setNewTag(detail.tag);
      setEditDesc(detail.description || "");
      setEditMechaName(detail.mecha_name || "");
      setEditMechaSeed(detail.mecha_seed || "");
      setEditPolicy(detail.join_policy === "approval" ? "approval" : "open");

      const { data: memberRows } = await supabase
        .from("clan_members")
        .select("user_id, role, joined_at, contributed_power, profiles(username, avatar_seed)")
        .eq("clan_id", detail.id)
        .order("contributed_power", { ascending: false })
        .order("joined_at", { ascending: true });
      const parsedMembers = (Array.isArray(memberRows) ? memberRows : []) as unknown as ClanMemberRow[];
      setMembers(parsedMembers);

      const myRole = user?.id ? parsedMembers.find((m) => m.user_id === user.id)?.role : undefined;
      if (myRole === "leader" || myRole === "officer") {
        const { data: reqRows } = await supabase
          .from("clan_join_requests")
          .select("id, user_id, created_at, profiles(username, avatar_seed)")
          .eq("clan_id", detail.id)
          .eq("status", "pending")
          .order("created_at", { ascending: true });
        setRequests((Array.isArray(reqRows) ? reqRows : []) as unknown as ClanJoinRequestRow[]);
      } else {
        setRequests([]);
      }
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
    const { data, error } = await supabase.rpc("join_or_request_clan", { p_clan_id: clan.id });
    if (error) {
      setMsg(
        error.message.includes("CLAN_FULL")
          ? isEn
            ? "This clan has reached the 50-member limit."
            : "Este clan alcanzó el límite máximo de 50 miembros."
          : error.message
      );
    } else {
      const res = data as { joined?: boolean; requested?: boolean } | null;
      if (res?.requested && !res?.joined) {
        setMsg(
          isEn
            ? "Join request sent. A clan leader or officer must approve it."
            : "Solicitud enviada. Un líder u oficial del clan debe aprobarla."
        );
      } else {
        setMsg(isEn ? "Welcome to the clan!" : "¡Bienvenido al clan!");
      }
    }
    await load();
  };

  const handleLeave = async () => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("leave_clan");
    if (error) {
      setMsg(error.message);
      await load();
      return;
    }
    const disbanded = Boolean((data as { disbanded?: boolean } | null)?.disbanded);
    if (disbanded) {
      setConfirmDisband(false);
      setMsg(isEn ? "Clan disbanded." : "Clan disuelto.");
      if (typeof window !== "undefined") {
        window.location.href = localizePath("/clans", locale);
        return;
      }
    } else {
      setMsg(isEn ? "Left clan." : "Saliste del clan.");
    }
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

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clan) return;
    setBusy(true);
    setMsg(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.rpc("rename_clan_or_tag", {
        p_clan_id: clan.id,
        p_new_name: newName.trim(),
        p_new_tag: newTag.trim().toUpperCase(),
      });
      if (error) {
        setMsg(
          error.message.includes("INSUFFICIENT_AP")
            ? isEn ? "Renaming requires 75 AP." : "Renombrar requiere 75 AP."
            : error.message
        );
        return;
      }
      setRenameOpen(false);
      setMsg(isEn ? "Clan updated (75 AP burned)." : "Clan actualizado (75 AP quemados).");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleReviewRequest = async (requestId: string, approve: boolean) => {
    setBusy(true);
    setMsg(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.rpc("review_clan_request", {
        p_request_id: requestId,
        p_approve: approve,
      });
      setMsg(
        error
          ? error.message.includes("CLAN_FULL")
            ? isEn
              ? "This clan has reached the 50-member limit."
              : "Este clan alcanzó el límite máximo de 50 miembros."
            : error.message
          : approve
            ? isEn ? "Request approved." : "Solicitud aprobada."
            : isEn ? "Request rejected." : "Solicitud rechazada."
      );
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleKick = async (targetUserId: string, username: string) => {
    if (!clan) return;
    setBusy(true);
    setMsg(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.rpc("kick_clan_member", {
        p_clan_id: clan.id,
        p_target_user_id: targetUserId,
      });
      setMsg(
        error
          ? error.message
          : isEn ? `Removed @${username}.` : `Se expulsó a @${username}.`
      );
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleTransferLeadership = async (targetUserId: string, username: string) => {
    if (!clan) return;
    const confirmed =
      typeof window === "undefined" ||
      window.confirm(
        isEn
          ? `Transfer clan leadership to @${username}? You will become an officer.`
          : `¿Transferir liderazgo del clan a @${username}? Pasarás a ser oficial.`
      );
    if (!confirmed) return;
    setBusy(true);
    setMsg(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.rpc("transfer_clan_leadership", {
        p_clan_id: clan.id,
        p_new_leader_id: targetUserId,
      });
      setMsg(
        error
          ? error.message
          : isEn ? `Leadership transferred to @${username}.` : `Liderazgo transferido a @${username}.`
      );
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clan) return;
    setBusy(true);
    setMsg(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.rpc("update_clan_settings", {
        p_clan_id: clan.id,
        p_description: editDesc.trim(),
        p_join_policy: editPolicy,
        p_mecha_name: editMechaName.trim(),
      });
      if (error) {
        setMsg(error.message);
        return;
      }
      const nextSeed = sanitizeMechaSeed(editMechaSeed);
      if (nextSeed && nextSeed !== clan.mecha_seed) {
        const { error: mechaErr } = await supabase.rpc("update_clan_mecha", {
          p_clan_id: clan.id,
          p_mecha_seed: nextSeed,
          p_mecha_name: editMechaName.trim() || clan.mecha_name,
        });
        if (mechaErr) {
          setMsg(mechaErr.message);
          return;
        }
      }
      setSettingsOpen(false);
      setMsg(isEn ? "Clan settings saved." : "Ajustes del clan guardados.");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleToggleOfficer = async (targetUserId: string, currentRole: ClanMemberRow["role"], username: string) => {
    if (!clan) return;
    const nextRole = currentRole === "officer" ? "member" : "officer";
    setBusy(true);
    setMsg(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.rpc("set_clan_member_role", {
        p_clan_id: clan.id,
        p_target_user_id: targetUserId,
        p_role: nextRole,
      });
      setMsg(
        error
          ? error.message
          : nextRole === "officer"
            ? isEn ? `@${username} promoted to Officer.` : `@${username} promovido a Oficial.`
            : isEn ? `@${username} set to Member.` : `@${username} ahora es Miembro.`
      );
      await load();
    } finally {
      setBusy(false);
    }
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
  const myMembership = user?.id ? members.find((m) => m.user_id === user.id) : undefined;
  const isMember = Boolean(myMembership);
  const isLeader = user?.id === clan.leader_id;
  const canManage = isLeader || myMembership?.role === "officer";

  return (
    <div className="space-y-6">
      <div className="bg-carbon border border-charcoal p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <div className="flex flex-col items-center gap-2">
          <MechaAvatar seed={clan.mecha_seed} accumulatedPower={clan.accumulated_power} size={96} showTierBadge />
          {canManage && (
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
            <span
              className={
                clan.join_policy === "approval"
                  ? "px-2 py-0.5 border border-arcade-amber/50 bg-arcade-amber/10 text-arcade-amber font-mono text-[10px] font-bold uppercase"
                  : "px-2 py-0.5 border border-emerald-500/50 bg-emerald-500/10 text-emerald-400 font-mono text-[10px] font-bold uppercase"
              }
            >
              {clan.join_policy === "approval"
                ? isEn ? "Approval required" : "Requiere aprobación"
                : isEn ? "Open" : "Abierto"}
            </span>
          </div>
          <p className="text-xs font-mono text-muted-gray">
            {clan.mecha_name} · {tier.code} {tier.name} · {members.length}/50 {isEn ? "members" : "miembros"}
          </p>
          {clan.description && <p className="text-sm text-silver-gray max-w-xl">{clan.description}</p>}
          <p className="font-mono text-sm text-arcade-amber font-bold tabular-nums">
            {Number(clan.accumulated_power).toLocaleString(isEn ? "en-US" : "es-ES")} PWR
          </p>
          <div className="pt-2 flex items-center justify-center sm:justify-start gap-2 flex-wrap">
            {!isMember ? (
              <button
                type="button"
                disabled={members.length >= 50}
                onClick={() => void handleJoin()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-arcade-cyan text-pure-black font-display text-xs font-bold uppercase rounded-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {members.length >= 50
                  ? isEn ? "Clan Full (50/50)" : "Clan Lleno (50/50)"
                  : clan.join_policy === "approval"
                    ? isEn ? "Request to Join" : "Solicitar Ingreso"
                    : isEn ? "Join Clan" : "Unirse al Clan"}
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
            ) : members.length === 1 ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (!confirmDisband) {
                    setConfirmDisband(true);
                    return;
                  }
                  void handleLeave();
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 border font-mono text-xs uppercase rounded-none cursor-pointer ${
                  confirmDisband
                    ? "bg-arcade-magenta/20 border-arcade-magenta text-arcade-magenta font-bold"
                    : "bg-obsidian border-charcoal hover:border-arcade-magenta text-muted-gray hover:text-arcade-magenta"
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {confirmDisband
                  ? isEn ? "Confirm Disband?" : "¿Confirmar Disolución?"
                  : isEn ? "Disband Clan" : "Disolver Clan"}
              </button>
            ) : null}
            {isLeader && (
              <button
                type="button"
                onClick={() => setRenameOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-obsidian border border-charcoal hover:border-arcade-amber text-xs font-mono text-silver-gray hover:text-pure-white uppercase rounded-none cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                {isEn ? "Rename / Tag (75 AP)" : "Renombrar / Tag (75 AP)"}
              </button>
            )}
            {canManage && (
              <button
                type="button"
                onClick={() => setSettingsOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-obsidian border border-charcoal hover:border-arcade-cyan text-xs font-mono text-silver-gray hover:text-pure-white uppercase rounded-none cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5" />
                {isEn ? "Settings" : "Ajustes"}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                downloadShareCardPng({
                  filename: `balddog-clan-${clan.tag.toLowerCase()}.png`,
                  kicker: "MECHA CLAN - VOXEL-BOT",
                  title: `${formatClanTag(clan.tag)} ${clan.name}`,
                  subtitle: `${clan.mecha_name} · ${tier.code} ${tier.name} · ${members.length}/50`,
                  metric: `${Number(clan.accumulated_power).toLocaleString(isEn ? "en-US" : "es-ES")} PWR`,
                  accentColor: "#06B6D4",
                });
                trackMissionEvent("share_link", { source: "clan_png_card" });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-obsidian border border-charcoal hover:border-arcade-cyan text-xs font-mono text-silver-gray hover:text-pure-white uppercase rounded-none cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {isEn ? "Mecha Card PNG" : "Tarjeta Mecha PNG"}
            </button>
          </div>
          {msg && <p className="text-xs font-mono text-arcade-amber pt-1">{msg}</p>}
        </div>
      </div>

      {/* Clan Settings Form (Leader / Officer) */}
      {canManage && settingsOpen && (
        <form
          onSubmit={(e) => void handleSaveSettings(e)}
          className="bg-carbon border border-arcade-cyan/50 p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-[10px] font-mono uppercase text-muted-gray">
              {isEn ? "Mecha Unit Name" : "Nombre del Mecha"}
              <input
                required
                minLength={2}
                maxLength={40}
                value={editMechaName}
                onChange={(e) => setEditMechaName(e.target.value)}
                className="w-full bg-obsidian border border-charcoal px-3 py-2 text-xs text-pure-white rounded-none"
              />
            </label>
            <label className="space-y-1 text-[10px] font-mono uppercase text-muted-gray">
              {isEn ? "Join Policy" : "Política de Ingreso"}
              <select
                value={editPolicy}
                onChange={(e) => setEditPolicy(e.target.value === "approval" ? "approval" : "open")}
                className="w-full bg-obsidian border border-charcoal px-3 py-2 text-xs text-pure-white rounded-none"
              >
                <option value="open">{isEn ? "Open (anyone can join)" : "Abierto (cualquiera entra)"}</option>
                <option value="approval">{isEn ? "Approval required" : "Requiere aprobación"}</option>
              </select>
            </label>
          </div>
          <div className="flex items-center gap-4 bg-obsidian border border-charcoal p-3 flex-wrap">
            <MechaAvatar
              seed={sanitizeMechaSeed(editMechaSeed) || clan.mecha_seed}
              accumulatedPower={clan.accumulated_power}
              size={64}
            />
            <div className="flex-1 min-w-[200px] space-y-1.5">
              <label className="block space-y-1 text-[10px] font-mono uppercase text-muted-gray">
                {isEn ? "Voxel-Bot Seed (live preview)" : "Semilla Voxel-Bot (vista previa en vivo)"}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={40}
                    value={editMechaSeed}
                    onChange={(e) => setEditMechaSeed(sanitizeMechaSeed(e.target.value))}
                    placeholder="mecha-01"
                    className="flex-1 bg-carbon border border-charcoal px-3 py-1.5 text-xs font-mono text-pure-white rounded-none"
                  />
                  <button
                    type="button"
                    onClick={() => setEditMechaSeed(generateRandomMechaSeed())}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-carbon border border-charcoal hover:border-arcade-cyan text-[10px] font-mono uppercase text-arcade-cyan rounded-none cursor-pointer"
                  >
                    <Dices className="h-3.5 w-3.5" />
                    {isEn ? "Random" : "Aleatorio"}
                  </button>
                </div>
              </label>
            </div>
          </div>
          <label className="block space-y-1 text-[10px] font-mono uppercase text-muted-gray">
            {isEn ? "Motto / Description" : "Lema / Descripción"}
            <textarea
              maxLength={300}
              rows={2}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full bg-obsidian border border-charcoal px-3 py-2 text-xs text-pure-white rounded-none"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="py-2 px-4 bg-arcade-cyan text-pure-black font-display text-xs font-bold uppercase rounded-none cursor-pointer disabled:opacity-50"
          >
            {isEn ? "Save Settings" : "Guardar Ajustes"}
          </button>
        </form>
      )}

      {/* Leader Rename Form */}
      {isLeader && renameOpen && (
        <form
          onSubmit={(e) => void handleRename(e)}
          className="bg-carbon border border-arcade-amber/50 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <label className="space-y-1 text-[10px] font-mono uppercase text-muted-gray">
            {isEn ? "Clan name" : "Nombre del clan"}
            <input
              required
              minLength={3}
              maxLength={40}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full bg-obsidian border border-charcoal px-3 py-2 text-xs text-pure-white rounded-none"
            />
          </label>
          <label className="space-y-1 text-[10px] font-mono uppercase text-muted-gray">
            {isEn ? "Tag (2-4 chars)" : "Tag (2-4 caract.)"}
            <input
              required
              minLength={2}
              maxLength={4}
              value={newTag}
              onChange={(e) => setNewTag(e.target.value.toUpperCase())}
              className="w-full bg-obsidian border border-charcoal px-3 py-2 text-xs text-pure-white font-mono uppercase rounded-none"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="py-2 px-4 bg-arcade-amber text-pure-black font-display text-xs font-bold uppercase rounded-none cursor-pointer disabled:opacity-50"
          >
            {isEn ? "Save (75 AP)" : "Guardar (75 AP)"}
          </button>
        </form>
      )}

      {/* Pending Join Requests (Leader / Officer) */}
      {canManage && requests.length > 0 && (
        <section className="bg-carbon border border-arcade-cyan/50 p-4 space-y-3">
          <h2 className="font-display text-sm font-bold uppercase text-pure-white">
            {isEn ? `Pending Requests (${requests.length})` : `Solicitudes Pendientes (${requests.length})`}
          </h2>
          <div className="space-y-2">
            {requests.map((req) => {
              const uname = req.profiles?.username || "player";
              return (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-2 bg-obsidian border border-charcoal px-3 py-2"
                >
                  <Link
                    href={localizePath(`/u/${encodeURIComponent(uname)}`, locale)}
                    className="inline-flex items-center gap-2 text-xs font-mono text-pure-white hover:text-arcade-cyan"
                  >
                    <DiceBearAvatar seed={req.profiles?.avatar_seed || uname} size={22} />
                    @{uname}
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleReviewRequest(req.id, true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-500/20 border border-emerald-500/50 text-emerald-400 font-mono text-[10px] uppercase cursor-pointer"
                    >
                      <Check className="h-3 w-3" />
                      {isEn ? "Approve" : "Aprobar"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleReviewRequest(req.id, false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-obsidian border border-charcoal text-arcade-magenta font-mono text-[10px] uppercase cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                      {isEn ? "Reject" : "Rechazar"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Full Member Roster */}
      <section className="bg-carbon border border-charcoal rounded-none overflow-hidden">
        <div className="px-4 py-3 border-b border-charcoal flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white flex items-center gap-2">
            <Users className="h-4 w-4 text-arcade-cyan" aria-hidden="true" />
            {isEn ? `Roster (${members.length}/50)` : `Miembros (${members.length}/50)`}
          </h2>
        </div>
        <div className="divide-y divide-charcoal/70">
          {members.map((m) => {
            const uname = m.profiles?.username || "player";
            const isSelf = m.user_id === user?.id;
            const roleBadge =
              m.role === "leader" ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-arcade-amber/50 bg-arcade-amber/10 text-arcade-amber font-mono text-[10px] uppercase">
                  <Crown className="h-3 w-3" /> {isEn ? "Leader" : "Líder"}
                </span>
              ) : m.role === "officer" ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-arcade-cyan/50 bg-arcade-cyan/10 text-arcade-cyan font-mono text-[10px] uppercase">
                  <Shield className="h-3 w-3" /> {isEn ? "Officer" : "Oficial"}
                </span>
              ) : (
                <span className="font-mono text-[10px] uppercase text-muted-gray">
                  {isEn ? "Member" : "Miembro"}
                </span>
              );

            return (
              <div
                key={m.user_id}
                className="px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap hover:bg-obsidian/40"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Link
                    href={localizePath(`/u/${encodeURIComponent(uname)}`, locale)}
                    className="inline-flex items-center gap-2 text-xs font-mono text-pure-white hover:text-arcade-amber"
                  >
                    <DiceBearAvatar seed={m.profiles?.avatar_seed || uname} size={26} />
                    <UsernameWithBadge username={uname} clanTag={clan.tag} />
                  </Link>
                  {roleBadge}
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 bg-obsidian border border-arcade-amber/40 font-mono text-[10px] font-bold text-arcade-amber tabular-nums">
                    +{Number(m.contributed_power ?? 0).toLocaleString(isEn ? "en-US" : "es-ES")} PWR
                  </span>
                  <span className="font-mono text-[10px] text-muted-gray">
                    {new Date(m.joined_at).toLocaleDateString(isEn ? "en-US" : "es-ES")}
                  </span>
                  {canManage && !isSelf && m.role !== "leader" && (
                    <>
                      {isLeader && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleToggleOfficer(m.user_id, m.role, uname)}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-obsidian border border-charcoal hover:border-arcade-cyan text-[10px] font-mono text-arcade-cyan uppercase cursor-pointer"
                            title={
                              m.role === "officer"
                                ? isEn ? "Demote to Member" : "Degradar a Miembro"
                                : isEn ? "Promote to Officer" : "Promover a Oficial"
                            }
                          >
                            <Shield className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleTransferLeadership(m.user_id, uname)}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-obsidian border border-charcoal hover:border-arcade-amber text-[10px] font-mono text-arcade-amber uppercase cursor-pointer"
                            title={isEn ? "Transfer leadership" : "Transferir liderazgo"}
                          >
                            <Crown className="h-3 w-3" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleKick(m.user_id, uname)}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-obsidian border border-charcoal hover:border-arcade-magenta text-[10px] font-mono text-arcade-magenta uppercase cursor-pointer"
                        title={isEn ? "Remove member" : "Expulsar"}
                      >
                        <UserMinus className="h-3 w-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
