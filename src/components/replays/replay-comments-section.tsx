"use client";

import * as React from "react";
import Link from "next/link";
import { Flag, MessageSquare, Send, Trash2 } from "lucide-react";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { useAuth } from "@/components/auth/auth-context";
import { dispatchCommunityEvent } from "@/lib/community-events";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { parseTimestampToFrame } from "@/lib/replay-utils";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface CommentRow {
  id: string;
  user_id: string;
  body: string;
  timestamp_frame: number | null;
  created_at: string;
  profiles?: { username?: string; avatar_seed?: string | null } | null;
}

export function ReplayCommentsSection({
  replayId,
  locale = "es",
  onSeekFrame,
}: {
  replayId: string;
  locale?: Locale;
  onSeekFrame?: (frame: number) => void;
}) {
  const isEn = locale === "en";
  const { user, openAuthModal } = useAuth();
  const [comments, setComments] = React.useState<CommentRow[]>([]);
  const [body, setBody] = React.useState("");
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("replay_comments")
      .select("id, user_id, body, timestamp_frame, created_at, profiles(username, avatar_seed)")
      .eq("replay_id", replayId)
      .eq("is_hidden", false)
      .order("created_at", { ascending: true })
      .limit(50);
    if (!error && Array.isArray(data)) {
      setComments(data as unknown as CommentRow[]);
    }
  }, [replayId]);

  React.useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login", `comment_replay_${replayId}`);
      return;
    }
    const trimmed = body.trim();
    if (!trimmed) return;
    const supabase = getSupabaseBrowserClient();
    await supabase.from("replay_comments").insert({
      replay_id: replayId,
      user_id: user.id,
      body: trimmed.slice(0, 300),
      timestamp_frame: parseTimestampToFrame(trimmed),
    });
    setBody("");
    await load();
  };

  const handleDeleteComment = async (commentId: string) => {
    if (confirmDeleteId !== commentId) {
      setConfirmDeleteId(commentId);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    await supabase.from("replay_comments").delete().eq("id", commentId);
    setConfirmDeleteId(null);
    setFeedback(isEn ? "Comment deleted." : "Comentario eliminado.");
    await load();
  };

  const handleReport = async (commentId: string) => {
    if (!user) {
      openAuthModal("login", `report_comment_${commentId}`);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    const { data } = await supabase.rpc("report_content", {
      p_target_type: "replay_comment",
      p_target_id: commentId,
      p_reason: "Community report",
    });
    const autoHidden = Boolean((data as { auto_hidden?: boolean } | null)?.auto_hidden);
    dispatchCommunityEvent({
      type: "content_reported",
      title: "Replay Comment Reported",
      description: `Comment ID \`${commentId}\` was flagged for review.${autoHidden ? " (Auto-hidden at 3 reports)" : ""}`,
      url: `https://bald.dog/en/replays/${encodeURIComponent(replayId)}/`,
    });
    setFeedback(
      autoHidden
        ? isEn
          ? "Comment auto-hidden by community moderation."
          : "Comentario ocultado automáticamente por moderación comunitaria."
        : isEn
          ? "Report submitted. Thank you."
          : "Reporte enviado. Gracias."
    );
    await load();
  };

  return (
    <div className="bg-carbon border border-charcoal p-4 space-y-3 rounded-none">
      <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-pure-white">
        <MessageSquare className="h-3.5 w-3.5 text-arcade-cyan" aria-hidden="true" />
        <span>
          {isEn ? "Comments" : "Comentarios"} ({comments.length})
        </span>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="flex gap-2">
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={300}
          placeholder={isEn ? "Add a comment (e.g. Great run at 02:15!)" : "Escribe un comentario (ej. ¡Brutal en 02:15!)"}
          className="flex-1 bg-obsidian border border-charcoal px-3 py-1.5 text-xs text-pure-white rounded-none focus:outline-none focus:border-steel"
        />
        <button
          type="submit"
          aria-label={isEn ? "Send" : "Enviar"}
          className="px-3 py-1.5 bg-arcade-cyan text-pure-black font-bold text-xs rounded-none cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>

      {feedback && (
        <p className="text-[11px] font-mono text-arcade-amber">{feedback}</p>
      )}

      {comments.length > 0 && (
        <ul className="space-y-2 max-h-60 overflow-y-auto">
          {comments.map((c) => {
            const author = c.profiles?.username || "player";
            const sec = c.timestamp_frame ? Math.floor(c.timestamp_frame / 60) : null;
            const label =
              sec !== null
                ? `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`
                : null;
            return (
              <li
                key={c.id}
                className="bg-obsidian border border-charcoal px-3 py-2 text-xs text-silver-gray flex items-start justify-between gap-2"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      href={localizePath(`/u/${encodeURIComponent(author)}`, locale)}
                      className="inline-flex items-center gap-1.5 font-mono text-[10px] text-pure-white hover:text-arcade-amber"
                    >
                      <DiceBearAvatar seed={c.profiles?.avatar_seed || author} size={18} />
                      @{author}
                    </Link>
                    {label && c.timestamp_frame !== null && (
                      onSeekFrame ? (
                        <button
                          type="button"
                          onClick={() => onSeekFrame(c.timestamp_frame!)}
                          className="inline-block px-1.5 py-0.5 bg-arcade-cyan/15 border border-arcade-cyan/50 hover:bg-arcade-cyan/25 text-arcade-cyan font-mono text-[10px] cursor-pointer"
                        >
                          @{label}
                        </button>
                      ) : (
                        <span className="inline-block px-1.5 py-0.5 bg-arcade-cyan/10 border border-arcade-cyan/40 text-arcade-cyan font-mono text-[10px]">
                          @{label}
                        </span>
                      )
                    )}
                  </div>
                  <div className="leading-relaxed">{c.body}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {user?.id === c.user_id && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteComment(c.id)}
                      aria-label={isEn ? "Delete comment" : "Eliminar comentario"}
                      className={`inline-flex items-center gap-1 px-1 py-0.5 border font-mono text-[10px] rounded-none cursor-pointer ${
                        confirmDeleteId === c.id
                          ? "border-arcade-magenta bg-arcade-magenta/20 text-arcade-magenta font-bold"
                          : "border-transparent text-muted-gray hover:text-arcade-magenta"
                      }`}
                    >
                      <Trash2 className="h-3 w-3" />
                      {confirmDeleteId === c.id ? (isEn ? "Confirm?" : "¿Confirmar?") : null}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleReport(c.id)}
                    title={isEn ? "Report" : "Reportar"}
                    aria-label={isEn ? "Report" : "Reportar"}
                    className="text-muted-gray hover:text-arcade-magenta shrink-0 cursor-pointer"
                  >
                    <Flag className="h-3 w-3" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
