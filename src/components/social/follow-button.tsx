"use client";

import * as React from "react";
import { useTranslation } from "@/components/i18n/locale-context";
import { Loader2, UserCheck, UserPlus } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { trackSocialAction } from "@/lib/analytics";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function FollowButton({
  targetUserId,
  targetUsername,
  initialFollowing = false,
  followingLabel,
  source,
  compact = false,
  onFollowChange,
}: {
  targetUserId?: string;
  targetUsername?: string;
  initialFollowing?: boolean;
  followingLabel?: string;
  source: string;
  compact?: boolean;
  onFollowChange?: (following: boolean) => void;
}) {
  const { user, profile, openAuthModal } = useAuth();
  const { t } = useTranslation();
  const [following, setFollowing] = React.useState(initialFollowing);
  const [prevInitialFollowing, setPrevInitialFollowing] = React.useState(initialFollowing);
  if (initialFollowing !== prevInitialFollowing) {
    setPrevInitialFollowing(initialFollowing);
    setFollowing(initialFollowing);
  }
  const [resolvedUserId, setResolvedUserId] = React.useState<string | undefined>(undefined);
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!user || targetUserId || !targetUsername) return;
    let cancelled = false;
    const supabase = getSupabaseBrowserClient();
    void supabase
      .rpc("get_follow_list", { p_user_id: user.id, p_kind: "following" })
      .then(({ data }) => {
        if (cancelled || !Array.isArray(data)) return;
        const match = (data as Array<{ user_id?: string; username?: string }>).find(
          (row) => row.username === targetUsername
        );
        if (match) {
          setFollowing(true);
          if (match.user_id) setResolvedUserId(match.user_id);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user, targetUserId, targetUsername]);

  if (targetUserId && user?.id === targetUserId) return null;
  if (targetUsername && profile?.username === targetUsername) return null;

  const resolveTargetId = async (): Promise<string | undefined> => {
    if (targetUserId) return targetUserId;
    if (resolvedUserId) return resolvedUserId;
    if (!targetUsername) return undefined;

    const supabase = getSupabaseBrowserClient();
    const { data: targetRow } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", targetUsername)
      .maybeSingle();

    const directId = (targetRow as { id?: string } | null)?.id;
    if (directId) {
      setResolvedUserId(directId);
      return directId;
    }

    const { data: leaderboardRows } = await supabase.rpc("get_global_leaderboard");
    if (Array.isArray(leaderboardRows)) {
      const match = (leaderboardRows as Array<{ user_id?: string; username?: string }>).find(
        (row) => row.username === targetUsername
      );
      if (match?.user_id) {
        setResolvedUserId(match.user_id);
        return match.user_id;
      }
    }

    return undefined;
  };

  const handleToggle = async () => {
    if (!user) {
      openAuthModal("login", `follow_${source}`);
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    const next = !following;
    setFollowing(next);
    addBreadcrumb("social", `${next ? "follow" : "unfollow"}:${source}`);
    try {
      const targetId = await resolveTargetId();
      if (!targetId) {
        throw new Error("Usuario no encontrado");
      }
      const supabase = getSupabaseBrowserClient();
      const rpcName = next ? "follow_user" : "unfollow_user";
      const { error } = await supabase.rpc(rpcName, {
        p_target_user_id: targetId,
      });
      if (error) throw error;
      onFollowChange?.(next);
      trackSocialAction(next ? "follow" : "unfollow", source);
    } catch (err) {
      console.error("[FollowButton]", err);
      setFollowing(!next);
      setErrorMsg(t.common.error);
      recordNonFatal(err, { area: "social", action: "follow_toggle" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleToggle()}
        title={following ? (followingLabel ? t.social.friendsTitle : t.social.following) : t.social.follow}
        aria-label={following ? (followingLabel ? t.social.friendsTitle : t.social.following) : t.social.follow}
        className={`inline-flex items-center gap-1.5 border text-xs font-mono transition-colors rounded-none cursor-pointer disabled:opacity-50 disabled:cursor-wait ${
          compact ? "px-2 py-1" : "px-3 py-1.5"
        } ${
          following
            ? "bg-obsidian border-steel text-silver-gray hover:border-arcade-magenta hover:text-arcade-magenta"
            : "bg-pure-white border-pure-white text-pure-black font-bold hover:bg-silver-gray"
        }`}
      >
        {busy ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {(followingLabel || !compact) && (
              <span>{following ? (followingLabel ?? t.social.following) : t.social.follow}</span>
            )}
          </>
        ) : following ? (
          <>
            <UserCheck className="h-3.5 w-3.5" />
            {(followingLabel || !compact) && <span>{followingLabel ?? t.social.following}</span>}
          </>
        ) : (
          <>
            <UserPlus className="h-3.5 w-3.5" />
            {!compact && <span>{t.social.follow}</span>}
          </>
        )}
      </button>
      {errorMsg && (
        <span className="text-[11px] font-mono text-arcade-magenta">{errorMsg}</span>
      )}
    </div>
  );
}
