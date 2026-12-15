import type { Metadata } from "next";
import { LocaleRedirect } from "@/components/i18n/locale-redirect";
import { RANKINGS_TABS, type RankingsTab } from "@/lib/rankings-url-utils";

export function generateStaticParams(): Array<{ tab: RankingsTab }> {
  return RANKINGS_TABS.map((tab) => ({ tab }));
}

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function RankingsTabRedirectPage() {
  return <LocaleRedirect />;
}
