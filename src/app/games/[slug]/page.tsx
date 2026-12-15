import type { Metadata } from "next";
import { LocaleRedirect } from "@/components/i18n/locale-redirect";
import { getPublicCatalog } from "@/lib/games";

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const games = await getPublicCatalog();
  const slugs = games
    .map((g) => g.slug)
    .filter((s): s is string => Boolean(s && s !== "_"));
  return [{ slug: "_" }, ...slugs.map((slug) => ({ slug }))];
}

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function GameDetailRedirectPage() {
  return <LocaleRedirect />;
}
