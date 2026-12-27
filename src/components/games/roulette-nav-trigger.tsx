"use client";

import * as React from "react";
import { Dices, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { getExpansionDictionary } from "@/i18n/expansion";
import { trackNavigation, trackPlayWebCtaClick } from "@/lib/analytics";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

let cachedGameSlugs: string[] | null = null;
let inflightGameSlugs: Promise<string[]> | null = null;

async function fetchGameSlugs(): Promise<string[]> {
  if (cachedGameSlugs && cachedGameSlugs.length > 0) {
    return cachedGameSlugs;
  }
  if (inflightGameSlugs) {
    return inflightGameSlugs;
  }

  inflightGameSlugs = (async () => {
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("games")
        .select("slug")
        .order("slug", { ascending: true });
      if (!error && Array.isArray(data)) {
        const slugs = data
          .map((row) => (typeof row.slug === "string" ? row.slug.trim() : ""))
          .filter(Boolean);
        if (slugs.length > 0) {
          cachedGameSlugs = slugs;
        }
        return slugs;
      }
    } catch {
      // silent fallback to /games
    } finally {
      inflightGameSlugs = null;
    }
    return [];
  })();

  return inflightGameSlugs;
}

export function RouletteNavTrigger({ locale }: { locale: Locale }) {
  const router = useRouter();
  const t = getExpansionDictionary(locale).roulette;
  const [isLoading, setIsLoading] = React.useState(false);
  const shortcutHandledRef = React.useRef(false);

  const navigateToRandomGame = React.useCallback(async () => {
    const validSlugs = await fetchGameSlugs();
    const randomSlug =
      validSlugs.length > 0
        ? validSlugs[Math.floor(Math.random() * validSlugs.length)]
        : null;
    const destination = randomSlug
      ? localizePath(`/games/${encodeURIComponent(randomSlug)}`, locale)
      : localizePath("/games", locale);

    trackNavigation(destination, "navbar_random", t.triggerLabel, false);
    trackPlayWebCtaClick("navbar_random", t.triggerLabel);
    router.push(destination);
  }, [locale, router, t.triggerLabel]);

  const handleRandomGameClick = React.useCallback(async () => {
    if (isLoading) return;
    setIsLoading(true);
    try {
      await navigateToRandomGame();
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, navigateToRandomGame]);

  // Support PWA shortcut: /?roulette=1
  React.useEffect(() => {
    if (typeof window === "undefined" || shortcutHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("roulette") === "1") {
      shortcutHandledRef.current = true;
      void navigateToRandomGame();
    }
  }, [navigateToRandomGame]);

  return (
    <button
      type="button"
      onClick={() => void handleRandomGameClick()}
      disabled={isLoading}
      title={t.triggerLabel}
      aria-label={t.triggerLabel}
      className="inline-flex items-center justify-center h-9 w-9 bg-carbon border border-charcoal hover:border-arcade-amber text-arcade-amber hover:text-pure-white disabled:opacity-60 rounded-none transition-colors cursor-pointer disabled:cursor-wait"
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Dices className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
