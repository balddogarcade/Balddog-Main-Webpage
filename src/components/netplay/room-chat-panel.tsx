"use client";

import * as React from "react";
import { MessageSquare, Send } from "lucide-react";
import { useTranslation } from "@/components/i18n/locale-context";
import { Button } from "@/components/ui/button";
import type { NetplayRoomMessage } from "@/lib/netplay/types";

interface RoomChatPanelProps {
  messages: NetplayRoomMessage[];
  disabled?: boolean;
  onSend: (text: string) => Promise<void>;
}

export function RoomChatPanel({
  messages,
  disabled = false,
  onSend,
}: RoomChatPanelProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const [draft, setDraft] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const endRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean || disabled || sending) return;
    setSending(true);
    try {
      await onSend(clean);
      setDraft("");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col border border-charcoal bg-carbon h-72">
      <div className="flex items-center gap-2 border-b border-charcoal px-3 py-2 text-xs font-mono uppercase text-muted-gray">
        <MessageSquare className="h-3.5 w-3.5" />
        <span>{isEn ? "Room Chat" : "Chat de Sala"}</span>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2 text-xs">
        {messages.length === 0 ? (
          <p className="text-muted-gray font-mono py-4 text-center">
            {isEn
              ? "No messages yet. Say hi!"
              : "Aún no hay mensajes. ¡Saluda!"}
          </p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="leading-relaxed">
              <span className="font-mono font-bold text-arcade-magenta">
                {m.username}:
              </span>{" "}
              <span className="text-silver-gray break-words">{m.body}</span>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-charcoal p-2"
      >
        <input
          type="text"
          value={draft}
          maxLength={240}
          disabled={disabled || sending}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            isEn ? "Write a message..." : "Escribe un mensaje..."
          }
          className="flex-1 border border-charcoal bg-obsidian px-2.5 py-1.5 text-xs text-pure-white placeholder:text-muted-gray focus:border-pure-white focus:outline-none disabled:opacity-50"
        />
        <Button
          type="submit"
          size="sm"
          disabled={disabled || sending || draft.trim().length === 0}
          aria-label={isEn ? "Send" : "Enviar"}
        >
          <Send className="h-3.5 w-3.5" />
        </Button>
      </form>
    </div>
  );
}
