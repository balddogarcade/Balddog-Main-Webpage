import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { WikiBrowser } from "@/components/wiki-browser";
import { getWikiArticleBySlug, WIKI_ARTICLES } from "@/data/wiki";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  LOCALES,
  localizePath,
  type Locale,
} from "@/i18n";

interface PageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export function generateStaticParams(): Array<{ locale: Locale; slug: string }> {
  return LOCALES.flatMap((locale) =>
    WIKI_ARTICLES.map((article) => ({ locale, slug: article.slug })),
  );
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = getDictionary(locale);
  const article = getWikiArticleBySlug(decodeURIComponent(slug), locale);

  if (!article) {
    return {
      title: t.wiki.notFoundTitle,
      robots: { index: false, follow: false },
    };
  }

  const canonicalPath = `/${locale}/wiki/${article.slug}/`;
  return {
    title: article.title,
    description: article.summary,
    alternates: {
      canonical: canonicalPath,
      languages: {
        es: `/es/wiki/${article.slug}/`,
        en: `/en/wiki/${article.slug}/`,
        "x-default": `/es/wiki/${article.slug}/`,
      },
    },
    openGraph: {
      type: "article",
      title: `${article.title} | ${t.common.brandName}`,
      description: article.summary,
      url: `https://bald.dog${canonicalPath}`,
      publishedTime: article.updatedAt,
      modifiedTime: article.updatedAt,
    },
    twitter: {
      card: "summary_large_image",
      title: `${article.title} | ${t.common.brandName}`,
      description: article.summary,
    },
  };
}

export default async function LocalizedWikiArticlePage({ params }: PageProps) {
  const { locale: rawLocale, slug } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = getDictionary(locale);
  const article = getWikiArticleBySlug(decodeURIComponent(slug), locale);

  if (!article) {
    notFound();
  }

  const homeHref = localizePath("/", locale);
  const wikiHref = localizePath("/wiki", locale);
  const pageUrl = `https://bald.dog/${locale}/wiki/${article.slug}/`;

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
        name: t.navbar.wiki,
        item: `https://bald.dog/${locale}/wiki/`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: article.title,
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
              href={wikiHref}
              className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.common.back}
            </Link>
            <span className="font-display text-sm font-bold uppercase tracking-wider text-pure-white truncate">
              {article.title}
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: t.navbar.home, href: homeHref },
              { label: t.navbar.wiki, href: wikiHref },
              { label: article.title },
            ]}
          />
        </div>
      </div>
      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
        <Suspense fallback={null}>
          <WikiBrowser initialSlug={article.slug} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
