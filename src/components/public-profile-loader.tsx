"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, UserX } from "lucide-react";
import { PublicProfileView } from "@/components/public-profile-view";
import {
  getPublicWebProfile,
  type PublicWebProfile,
} from "@/lib/arcade-profile";
import { getSupporterUsernames } from "@/lib/supporters";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath, stripLocalePrefix } from "@/i18n/routing";

function extractUsernameFromPath(): string {
  if (typeof window === "undefined") return "";
  const cleanPath = stripLocalePrefix(window.location.pathname);
  const match = cleanPath.match(/^\/u\/([^/]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : "";
}

export function PublicProfileLoader() {
  const { locale, t } = useTranslation();
  const [username, setUsername] = React.useState("");
  const [profile, setProfile] = React.useState<PublicWebProfile | null>(null);
  const [isSupporter, setIsSupporter] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    async function load() {
      const resolved = extractUsernameFromPath();
      if (!active) return;
      setUsername(resolved);
      if (!resolved || resolved === "_") {
        setLoading(false);
        return;
      }
      try {
        const data = await getPublicWebProfile(resolved);
        if (!active) return;
        setProfile(data);
        if (data?.username) {
          const supporters = await getSupporterUsernames([data.username]);
          if (active) setIsSupporter(supporters.has(data.username));
        }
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
          <span>{t.profile.loadingProfile}</span>
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full bg-carbon border border-charcoal p-6 text-center space-y-4 rounded-none">
          <div className="mx-auto h-12 w-12 bg-obsidian border border-steel flex items-center justify-center rounded-none">
            <UserX className="h-6 w-6 text-muted-gray" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-xl font-bold text-pure-white">
              {t.profile.notFoundTitle}
            </h1>
            <p className="text-xs font-mono text-muted-gray">
              {t.profile.notFoundDescriptionPrefix} &ldquo;{username || "_"}&rdquo;.
            </p>
          </div>
          <Link
            href={localizePath("/", locale)}
            className="inline-flex items-center gap-2 bg-pure-white text-pure-black px-4 py-2 font-display text-xs font-bold uppercase tracking-wider hover:bg-silver-gray transition-colors rounded-none"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.profile.backToHome}
          </Link>
        </div>
      </main>
    );
  }

  return <PublicProfileView profile={profile} isSupporter={isSupporter} />;
}
