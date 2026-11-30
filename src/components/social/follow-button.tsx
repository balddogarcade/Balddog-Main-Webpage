"use client";

import * as React from "react";
import { UserCheck, UserPlus } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { trackSocialAction } from "@/lib/analytics";
import { recordNonFatal } from "@/lib/diagnostics";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function FollowButton({
  targetUserId,
  targetUsername,
  initialFollowing = false,
  source,
  compact = false,
  onFollowChange,
}: {
  targetUserId?: string;
  targetUsername?: string;
  initialFollowing?: boolean;
  source: string;
  compact?: boolean;
  onFollowChange?: (following: boolean) => void;
}) {
  const { user, profile, openAuthModal } = useAuth();
  const [following, setFollowing] = React.useState(initialFollowing);
  const [busy, setBusy] = React.useState(false);

  if (targetUserId && user?.id === targetUserId) return null;
  if (targetUsername && profile?.username === targetUsername) return null;

  const handleToggle = async () => {
    if (!user) {
      openAuthModal("login", `follow_${source}`);
      return;
    }
    setBusy(true);
    const next = !following;
    setFollowing(next);
    try {
      const supabase = getSupabaseBrowserClient();
      let resolvedId = targetUserId;
      if (!resolvedId && targetUsername) {
        const { data: targetRow } = await supabase
          .from("profiles")
          .select("id")
          .eq("username", targetUsername)
          .maybeSingle();
        resolvedId = (targetRow as { id?: string } | null)?.id;
      }
      if (!resolvedId) {
        throw new Error("Usuario no encontrado");
      }
      const rpcName = next ? "follow_user" : "unfollow_user";
      const { error } = await supabase.rpc(rpcName, {
        p_target_user_id: resolvedId,
      });
      if (error) throw error;
      onFollowChange?.(next);
      trackSocialAction(next ? "follow" : "unfollow", source);
    } catch (err) {
      setFollowing(!next);
      recordNonFatal(err, { area: "social", action: "follow_toggle" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => void handleToggle()}
      className={`inline-flex items-center gap-1.5 border text-xs font-mono transition-colors rounded-none disabled:opacity-50 ${
        compact ? "px-2 py-1" : "px-3 py-1.5"
      } ${
        following
          ? "bg-obsidian border-steel text-silver-gray hover:border-arcade-magenta hover:text-arcade-magenta"
          : "bg-pure-white border-pure-white text-pure-black font-bold hover:bg-silver-gray"
      }`}
    >
      {following ? (
        <>
          <UserCheck className="h-3.5 w-3.5" />
          {!compact && <span>Siguiendo</span>}
        </>
      ) : (
        <>
          <UserPlus className="h-3.5 w-3.5" />
          {!compact && <span>Seguir</span>}
        </>
      )}
    </button>
  );
}
