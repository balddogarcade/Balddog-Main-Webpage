"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Hash, Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { useTranslation } from "@/components/i18n/locale-context";
import { Button } from "@/components/ui/button";
import { localizePath } from "@/i18n/routing";
import { trackEvent } from "@/lib/analytics";
import { joinRoomByCode } from "@/lib/netplay/rooms-service";

export function JoinByCodeBar() {
  const router = useRouter();
  const { locale } = useTranslation();
  const { user, openAuthModal } = useAuth();
  const isEn = locale === "en";

  const [code, setCode] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (clean.length < 4) return;
    if (!user || user.is_anonymous) {
      openAuthModal();
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const room = await joinRoomByCode(clean);
      trackEvent("netplay_room_joined", { method: "code" });
      router.push(localizePath(`/room/${room.id}`, locale));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
            ? "Room not found or full."
            : "Sala no encontrada o llena."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleJoin} className="flex flex-col sm:flex-row gap-2">
      <div className="relative flex-1 sm:max-w-[210px]">
        <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-gray" />
        <input
          type="text"
          value={code}
          maxLength={8}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            if (error) setError(null);
          }}
          placeholder={isEn ? "Room code" : "Código de sala"}
          className="w-full border border-charcoal bg-obsidian pl-8 pr-3 py-2 font-mono text-xs uppercase tracking-wider text-pure-white placeholder:text-muted-gray focus:border-pure-white focus:outline-none"
        />
      </div>
      <Button
        type="submit"
        size="sm"
        variant="outline"
        disabled={loading || code.trim().length < 4}
        className="gap-1.5 border-charcoal bg-carbon text-pure-white hover:bg-graphite"
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <ArrowRight className="h-3.5 w-3.5" />
        )}
        <span>{isEn ? "Join" : "Unirse"}</span>
      </Button>
      {error ? (
        <span className="self-center font-mono text-[11px] text-red-400">
          {error}
        </span>
      ) : null}
    </form>
  );
}
