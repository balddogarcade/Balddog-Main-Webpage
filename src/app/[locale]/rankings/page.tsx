import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { RankingsView } from "@/components/rankings/rankings-view";
import { getPublicCatalogSummary } from "@/lib/games";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  localizePath,
} from "@/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = getDictionary(locale);
  const canonical = `/${locale}/rankings/`;

  return {
    title: t.rankings.pageTitle,
    description: t.rankings.pageDescription,
    alternates: {
      canonical,
      languages: {
        es: "/es/rankings/",
        en: "/en/rankings/",
        "x-default": "/es/rankings/",
      },
    },
    openGraph: {
      title: `${t.rankings.pageTitle} | ${t.common.brandName}`,
      description: t.rankings.pageDescription,
      url: `https://bald.dog${canonical}`,
    },
    twitter: {
      card: "summary_large_image",
      title: `${t.rankings.pageTitle} | ${t.common.brandName}`,
      description: t.rankings.pageDescription,
    },
  };
}

export default async function LocalizedRankingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = getDictionary(locale);
  const games = await getPublicCatalogSummary();
  const homeHref = localizePath("/", locale);

  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <Navbar />
      <div className="border-b border-charcoal bg-pure-black">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Link
              href={homeHref}
              className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.common.back}
            </Link>
            <span className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
              {t.rankings.headerTitle}
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: t.navbar.home, href: homeHref },
              { label: t.navbar.rankings },
            ]}
          />
        </div>
      </div>
      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
        <Suspense fallback={null}>
          <RankingsView games={games} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
