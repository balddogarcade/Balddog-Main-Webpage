import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { CatalogHubView } from "@/components/games/catalog-hub-view";
import { getPublicCatalogSummary } from "@/lib/games";
import { CATALOG_TAB_META } from "@/lib/catalog-tabs-utils";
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
  const { locale: raw } = await params;
  const locale = isValidLocale(raw) ? raw : DEFAULT_LOCALE;
  const isEn = locale === "en";
  const meta = CATALOG_TAB_META[locale].collections;
  const ogImage = `https://bald.dog/api/og?type=collections&title=${encodeURIComponent(meta.title)}&subtitle=${encodeURIComponent(isEn ? "Official & community curated lists" : "Listas oficiales y comunitarias")}&tag=BALD.DOG%2FCOLLECTIONS`;

  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: `/${locale}/games/collections/`,
      languages: {
        es: "/es/games/collections/",
        en: "/en/games/collections/",
        "x-default": "/es/games/collections/",
      },
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
      images: [ogImage],
    },
  };
}

export default async function CatalogCollectionsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = isValidLocale(raw) ? raw : DEFAULT_LOCALE;
  const t = getDictionary(locale);
  const games = await getPublicCatalogSummary();
  const homeHref = localizePath("/", locale);
  const gamesHref = localizePath("/games", locale);
  const sectionTitle = CATALOG_TAB_META[locale].collections.label;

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
              {sectionTitle}
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: t.navbar.home, href: homeHref },
              { label: t.navbar.catalog, href: gamesHref },
              { label: sectionTitle },
            ]}
          />
        </div>
      </div>
      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
        <Suspense fallback={null}>
          <CatalogHubView games={games} initialTab="collections" />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
