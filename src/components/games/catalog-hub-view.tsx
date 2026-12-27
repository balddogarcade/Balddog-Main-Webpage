"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Coins, Crown, Gamepad2, Layers } from "lucide-react";
import type { CatalogGameSummary } from "@/types/game";
import { CatalogGrid } from "@/components/games/catalog-grid";
import { CollectionsDirectoryView } from "@/components/games/collections-directory-view";
import { GotwTab } from "@/components/rankings/gotw-tab";
import { BountiesTab } from "@/components/rankings/bounties-tab";
import { GotwBanner } from "@/components/gotw/gotw-banner";
import { useTranslation } from "@/components/i18n/locale-context";
import { trackFilter } from "@/lib/analytics";
import { getActiveGotwWeek, type ActiveGotwSummary } from "@/lib/gotw";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  buildCatalogTabUrl,
  CATALOG_TAB_META,
  resolveCatalogTab,
  type CatalogTab,
} from "@/lib/catalog-tabs-utils";

export function CatalogHubView({
  games,
  initialTab = "catalog",
}: {
  games: CatalogGameSummary[];
  initialTab?: CatalogTab;
}) {
  const { locale } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const resolvedTab = tabParam ? resolveCatalogTab(tabParam) : initialTab;

  const [mode, setMode] = React.useState<CatalogTab>(resolvedTab);
  const [prevTabKey, setPrevTabKey] = React.useState<string>(
    `${tabParam ?? ""}|${initialTab}`
  );
  const [activeGotw, setActiveGotw] = React.useState<ActiveGotwSummary | null>(null);

  const currentTabKey = `${tabParam ?? ""}|${initialTab}`;
  if (currentTabKey !== prevTabKey) {
    setPrevTabKey(currentTabKey);
    if (tabParam !== null) {
      setMode(resolveCatalogTab(tabParam));
    } else {
      setMode(initialTab);
    }
  }

  React.useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    getActiveGotwWeek(supabase as unknown as Parameters<typeof getActiveGotwWeek>[0])
      .then((row) => {
        if (active && row) setActiveGotw(row);
      })
      .catch(() => {
        // Non-fatal
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectTab = (nextTab: CatalogTab) => {
    setMode(nextTab);
    trackFilter("catalog_tab", nextTab, "games_catalog");
    router.push(buildCatalogTabUrl(nextTab, locale), {
      scroll: false,
    });
  };

  const tabMeta = CATALOG_TAB_META[locale];

  return (
    <div className="space-y-6">
      {activeGotw && mode !== "gotw" && (
        <GotwBanner
          isoWeek={activeGotw.iso_week}
          gameSlug={activeGotw.game_slug}
          gameTitle={activeGotw.game_title}
          endsAtIso={activeGotw.ends_at}
          locale={locale}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal pb-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleSelectTab("catalog")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase border cursor-pointer ${
              mode === "catalog"
                ? "bg-pure-white text-pure-black border-pure-white font-bold"
                : "bg-carbon text-silver-gray border-charcoal hover:border-steel"
            }`}
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            {tabMeta.catalog.label}
          </button>
          <button
            type="button"
            onClick={() => handleSelectTab("gotw")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase border cursor-pointer ${
              mode === "gotw"
                ? "bg-pure-white text-pure-black border-pure-white font-bold"
                : "bg-carbon text-silver-gray border-charcoal hover:border-steel"
            }`}
          >
            <Crown className="h-3.5 w-3.5" />
            {tabMeta.gotw.label}
          </button>
          <button
            type="button"
            onClick={() => handleSelectTab("collections")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase border cursor-pointer ${
              mode === "collections"
                ? "bg-pure-white text-pure-black border-pure-white font-bold"
                : "bg-carbon text-silver-gray border-charcoal hover:border-steel"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            {tabMeta.collections.label}
          </button>
          <button
            type="button"
            onClick={() => handleSelectTab("bounties")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase border cursor-pointer ${
              mode === "bounties"
                ? "bg-pure-white text-pure-black border-pure-white font-bold"
                : "bg-carbon text-silver-gray border-charcoal hover:border-steel"
            }`}
          >
            <Coins className="h-3.5 w-3.5" />
            {tabMeta.bounties.label}
          </button>
        </div>
      </div>

      {mode === "gotw" ? (
        <GotwTab locale={locale} />
      ) : mode === "collections" ? (
        <CollectionsDirectoryView locale={locale} />
      ) : mode === "bounties" ? (
        <BountiesTab locale={locale} />
      ) : (
        <CatalogGrid games={games} />
      )}
    </div>
  );
}
