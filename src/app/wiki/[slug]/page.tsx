import type { Metadata } from "next";
import { LocaleRedirect } from "@/components/i18n/locale-redirect";
import { WIKI_ARTICLES } from "@/data/wiki";

export function generateStaticParams(): Array<{ slug: string }> {
  return WIKI_ARTICLES.map((article) => ({ slug: article.slug }));
}

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function WikiArticleRedirectPage() {
  return <LocaleRedirect />;
}
