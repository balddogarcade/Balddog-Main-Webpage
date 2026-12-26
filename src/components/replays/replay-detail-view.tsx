"use client";

import * as React from "react";
import Link from "next/link";
import { trackNavigation, trackShare } from "@/lib/analytics";
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Cpu,
  Gamepad2,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { useAuth } from "@/components/auth/auth-context";
import { ReplayPlayer } from "@/components/replay-player-modal";
import { ReplayReactionsBar } from "@/components/replays/replay-reactions-bar";
import { ReplayCommentsSection } from "@/components/replays/replay-comments-section";
import { countryCodeToFlagEmoji } from "@/lib/arcade-profile";
import { copyShareUrlWithTracking } from "@/lib/share-tracking";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { LatestReplayItem } from "@/lib/arcade-stats";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";

export function ReplayDetailView({ replay }: { replay: LatestReplayItem }) {
  const { locale, t } = useTranslation();
  const { profile: myProfile } = useAuth();
  const [copied, setCopied] = React.useState(false);
  const [seekRequest, setSeekRequest] = React.useState<{ frame: number; nonce: number } | null>(null);
  const [clanTag, setClanTag] = React.useState<string | null>(null);
  const flag = countryCodeToFlagEmoji(replay.country_code);

  React.useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    supabase
      .rpc("get_public_profile_extras", { p_username: replay.username })
      .then(
        ({ data }) => {
          const tag = (data as { clan?: { tag?: string } | null } | null)?.clan?.tag;
          if (active && tag) setClanTag(tag.toUpperCase());
        },
        () => undefined
      );
    return () => {
      active = false;
    };
  }, [replay.username]);

  const formattedDate = React.useMemo(() => {
    try {
      return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-ES", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(replay.achieved_at));
    } catch {
      return replay.achieved_at;
    }
  }, [replay.achieved_at, locale]);

  const handleCopyLink = async () => {
    if (typeof window === "undefined") return;
    await copyShareUrlWithTracking(window.location.href, myProfile?.username, "replay_detail");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-obsidian text-pure-white">
      {/* Top Bar estilo páginas internas */}
      <div className="border-b border-charcoal bg-pure-black">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={localizePath("/", locale)}
              className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.common.back}
            </Link>
            <span className="font-display text-sm font-bold uppercase tracking-wider text-pure-white truncate">
              {replay.game_title}
            </span>
          </div>

          <Breadcrumb
            items={[
              { label: t.navbar.home, href: localizePath("/", locale) },
              { label: t.rankings.tabs.replays.label },
              { label: replay.username, href: localizePath(`/u/${encodeURIComponent(replay.username)}`, locale) },
            ]}
          />
        </div>
      </div>

      {/* Contenido principal */}
      <main className="mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-8 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Reproductor embebido */}
          <div className="lg:col-span-8">
            <ReplayPlayer replay={replay} seekRequest={seekRequest} />
          </div>

          {/* Ficha técnica de la repetición */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-carbon border border-charcoal p-5 space-y-4 rounded-none">
              <div className="flex items-center justify-between gap-2 border-b border-charcoal pb-3">
                <span className="font-mono text-[11px] uppercase tracking-wider text-muted-gray">
                  {t.replays.officialReplayLabel}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-obsidian border border-steel text-[11px] font-mono text-arcade-mint rounded-none">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {replay.verification_status}
                </span>
              </div>

              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted-gray">
                  {t.rankings.colScore}
                </p>
                <p className="font-display text-3xl font-bold text-arcade-amber flex items-center gap-2 mt-1">
                  <Trophy className="h-6 w-6 shrink-0" />
                  {replay.score.toLocaleString(locale === "en" ? "en-US" : "es-ES")}
                </p>
              </div>

              <div className="border-t border-charcoal pt-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-muted-gray">{t.replays.playerLabel}</span>
                  <Link
                    href={localizePath(`/u/${encodeURIComponent(replay.username)}`, locale)}
                    onClick={() => trackNavigation(localizePath(`/u/${replay.username}`, locale), "replay_detail_player", replay.username)}
                    className="inline-flex items-center gap-2 font-display text-sm font-bold text-pure-white hover:text-arcade-cyan transition-colors"
                  >
                    <DiceBearAvatar
                      seed={replay.avatar_seed || replay.username}
                      size={22}
                    />
                    <UsernameWithBadge
                      username={replay.username}
                      clanTag={clanTag}
                      isSupporter={replay.is_supporter}
                      globalPoints={replay.global_points}
                    />
                    {flag && <span aria-hidden="true">{flag}</span>}
                  </Link>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-muted-gray flex items-center gap-1.5">
                    <Gamepad2 className="h-3.5 w-3.5" />
                    {t.replays.gameLabel}
                  </span>
                  <Link
                    href={localizePath(`/games/${encodeURIComponent(replay.game_slug)}`, locale)}
                    onClick={() => trackNavigation(localizePath(`/games/${replay.game_slug}`, locale), "replay_detail_game", replay.game_title)}
                    className="font-mono text-xs text-pure-white hover:text-arcade-cyan transition-colors text-right truncate max-w-[200px]"
                  >
                    {replay.game_title}
                  </Link>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-muted-gray flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5" />
                    {t.replays.systemLabel}
                  </span>
                  <span className="font-mono text-xs text-silver-gray">
                    {replay.system}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-muted-gray flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {t.rankings.colDate}
                  </span>
                  <span className="font-mono text-xs text-silver-gray">
                    {formattedDate}
                  </span>
                </div>
              </div>

              <div className="border-t border-charcoal pt-4">
                <button
                  type="button"
                  onClick={() => {
                    void handleCopyLink();
                    trackShare("replay", replay.id, "clipboard");
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 bg-obsidian border border-steel hover:border-pure-white px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-pure-white transition-colors rounded-none"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-arcade-mint" />
                      {t.rankings.copiedLink}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      {t.replays.shareAria}
                    </>
                  )}
                </button>
              </div>
              <ReplayReactionsBar replayId={replay.id} />
            </div>
            <ReplayCommentsSection
              replayId={replay.id}
              locale={locale}
              onSeekFrame={(frame) => setSeekRequest({ frame, nonce: Date.now() })}
            />
          </aside>
        </div>
      </main>
    </div>
  );
}
