"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Film, Loader2 } from "lucide-react";
import { ReplayDetailView } from "@/components/replays/replay-detail-view";
import type { LatestReplayItem } from "@/lib/arcade-stats";
import { getPublicReplayById } from "@/lib/replays";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath, stripLocalePrefix } from "@/i18n/routing";

function extractReplayIdFromPath(): string {
  if (typeof window === "undefined") return "";
  const cleanPath = stripLocalePrefix(window.location.pathname);
  const match = cleanPath.match(/^\/replays\/([^/]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : "";
}

export function ReplayDetailLoader() {
  const { locale, t } = useTranslation();
  const [replayId, setReplayId] = React.useState("");
  const [replay, setReplay] = React.useState<LatestReplayItem | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    async function load() {
      const resolved = extractReplayIdFromPath();
      if (!active) return;
      setReplayId(resolved);
      if (!resolved || resolved === "_") {
        setLoading(false);
        return;
      }
      try {
        const data = await getPublicReplayById(resolved);
        if (active) setReplay(data);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="flex items-center gap-3 border border-charcoal bg-carbon px-5 py-3 font-mono text-xs text-silver-gray">
          <Loader2 className="h-4 w-4 animate-spin text-arcade-magenta" />
          <span>{t.replays.loadingReplay}</span>
        </div>
      </main>
    );
  }

  if (!replay) {
    return (
      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full bg-carbon border border-charcoal p-6 text-center space-y-4 rounded-none">
          <div className="mx-auto h-12 w-12 bg-obsidian border border-steel flex items-center justify-center rounded-none">
            <Film className="h-6 w-6 text-muted-gray" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-xl font-bold text-pure-white">
              {t.replays.notFoundTitle}
            </h1>
            <p className="text-xs font-mono text-muted-gray">
              {t.replays.notFoundDescriptionPrefix} &ldquo;{replayId || "_"}&rdquo;.
            </p>
          </div>
          <Link
            href={localizePath("/", locale)}
            className="inline-flex items-center gap-2 bg-pure-white text-pure-black px-4 py-2 font-display text-xs font-bold uppercase tracking-wider hover:bg-silver-gray transition-colors rounded-none"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.replays.backToHome}
          </Link>
        </div>
      </main>
    );
  }

  return <ReplayDetailView replay={replay} />;
}
