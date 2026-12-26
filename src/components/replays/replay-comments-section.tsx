"use client";

import * as React from "react";
import { MessageSquare, Send } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import type { Locale } from "@/i18n/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface CommentRow {
  id: string;
  body: string;
  timestamp_frame: number | null;
  created_at: string;
}

export function ReplayCommentsSection({
  replayId,
  locale = "es",
}: {
  replayId: string;
  locale?: Locale;
}) {
  const isEn = locale === "en";
  const { user, openAuthModal } = useAuth();
  const [comments, setComments] = React.useState<CommentRow[]>([]);
  const [body, setBody] = React.useState("");

  const load = React.useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("replay_comments")
      .select("id, body, timestamp_frame, created_at")
      .eq("replay_id", replayId)
      .eq("is_hidden", false)
      .order("created_at", { ascending: true })
      .limit(50);
    if (!error && Array.isArray(data)) {
      setComments(data as CommentRow[]);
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
    });
    setBody("");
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

      {comments.length > 0 && (
        <ul className="space-y-2 max-h-60 overflow-y-auto">
          {comments.map((c) => (
            <li
              key={c.id}
              className="bg-obsidian border border-charcoal px-3 py-2 text-xs text-silver-gray"
            >
              {c.body}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
