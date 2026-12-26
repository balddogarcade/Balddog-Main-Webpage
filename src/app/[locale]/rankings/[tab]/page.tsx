import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { RankingsView } from "@/components/rankings/rankings-view";
import { getPublicCatalogSummary } from "@/lib/games";
import { RANKINGS_TABS, type RankingsTab } from "@/lib/rankings-url-utils";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  LOCALES,
  localizePath,
  type Locale,
} from "@/i18n";

interface PageProps {
  params: Promise<{ locale: string; tab: string }>;
}

function isRankingsTab(value: string): value is RankingsTab {
  return (RANKINGS_TABS as readonly string[]).includes(value);
}

export function generateStaticParams(): Array<{
  locale: Locale;
  tab: RankingsTab;
}> {
  return LOCALES.flatMap((locale) =>
    RANKINGS_TABS.map((tab) => ({ locale, tab })),
  );
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: rawLocale, tab } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = getDictionary(locale);
  const normalized = decodeURIComponent(tab).trim().toLowerCase();

  if (!isRankingsTab(normalized)) {
    return {
      title: t.rankings.notFoundTitle,
      robots: { index: false, follow: false },
    };
  }

  const meta = t.rankings.tabs[normalized];
  const canonicalPath = `/${locale}/rankings/${normalized}/`;
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: canonicalPath,
      languages: {
        es: `/es/rankings/${normalized}/`,
        en: `/en/rankings/${normalized}/`,
        "x-default": `/es/rankings/${normalized}/`,
      },
    },
    openGraph: {
      type: "website",
      title: `${meta.title} | ${t.common.brandName}`,
      description: meta.description,
      url: `https://bald.dog${canonicalPath}`,
    },
    twitter: {
      card: "summary_large_image",
      title: `${meta.title} | ${t.common.brandName}`,
      description: meta.description,
    },
  };
}

export default async function LocalizedRankingsTabPage({ params }: PageProps) {
  const { locale: rawLocale, tab } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = getDictionary(locale);
  const normalized = decodeURIComponent(tab).trim().toLowerCase();

  if (!isRankingsTab(normalized)) {
    notFound();
  }

  const games = await getPublicCatalogSummary();
  const meta = t.rankings.tabs[normalized];
  const homeHref = localizePath("/", locale);
  const rankingsHref = localizePath("/rankings", locale);
  const pageUrl = `https://bald.dog/${locale}/rankings/${normalized}/`;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: t.navbar.home,
        item: `https://bald.dog/${locale}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: t.navbar.rankings,
        item: `https://bald.dog/${locale}/rankings/`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: meta.label,
        item: pageUrl,
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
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
              {meta.label}
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: t.navbar.home, href: homeHref },
              { label: t.navbar.rankings, href: rankingsHref },
              { label: meta.label },
            ]}
          />
        </div>
      </div>
      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
        <Suspense fallback={null}>
          <RankingsView games={games} initialTab={normalized} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
