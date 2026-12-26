import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { WikiDocsShell } from "@/components/wiki/wiki-docs-shell";
import { WikiMarkdownRenderer } from "@/components/wiki/wiki-markdown-renderer";
import {
  getAllWikiDocuments,
  getWikiDocCategories,
  getWikiDocumentBySlug,
  getWikiNavIndex,
  getWikiPrevNext,
} from "@/lib/wiki-content";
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
    getAllWikiDocuments(locale).map((doc) => ({ locale, slug: doc.meta.slug }))
  );
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = getDictionary(locale);
  const doc = getWikiDocumentBySlug(decodeURIComponent(slug), locale);

  if (!doc) {
    return {
      title: t.wiki.notFoundTitle,
      robots: { index: false, follow: false },
    };
  }

  const canonicalPath = `/${locale}/wiki/${doc.meta.slug}/`;
  return {
    title: doc.meta.title,
    description: doc.meta.summary,
    alternates: {
      canonical: canonicalPath,
      languages: {
        es: `/es/wiki/${doc.meta.slug}/`,
        en: `/en/wiki/${doc.meta.slug}/`,
        "x-default": `/es/wiki/${doc.meta.slug}/`,
      },
    },
    openGraph: {
      type: "article",
      title: `${doc.meta.title} | ${t.common.brandName}`,
      description: doc.meta.summary,
      url: `https://bald.dog${canonicalPath}`,
      publishedTime: doc.meta.updatedAt,
      modifiedTime: doc.meta.updatedAt,
    },
    twitter: {
      card: "summary_large_image",
      title: `${doc.meta.title} | ${t.common.brandName}`,
      description: doc.meta.summary,
    },
  };
}

export default async function LocalizedWikiArticlePage({ params }: PageProps) {
  const { locale: rawLocale, slug } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = getDictionary(locale);
  const decodedSlug = decodeURIComponent(slug);
  const doc = getWikiDocumentBySlug(decodedSlug, locale);

  if (!doc) {
    notFound();
  }

  const homeHref = localizePath("/", locale);
  const wikiHref = localizePath("/wiki", locale);
  const pageUrl = `https://bald.dog/${locale}/wiki/${doc.meta.slug}/`;

  const categories = getWikiDocCategories(locale);
  const navItems = getWikiNavIndex(locale);
  const { prev, next } = getWikiPrevNext(doc.meta.slug, locale);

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
        name: doc.meta.title,
        item: pageUrl,
      },
    ],
  };

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: doc.meta.title,
    description: doc.meta.summary,
    datePublished: doc.meta.updatedAt,
    dateModified: doc.meta.updatedAt,
    mainEntityOfPage: pageUrl,
    publisher: {
      "@type": "Organization",
      name: "bald.dog ARCADE",
      url: "https://bald.dog",
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <Navbar />
      <div className="border-b border-charcoal bg-pure-black">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={wikiHref}
              className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.common.back}
            </Link>
            <span className="font-display text-sm font-bold uppercase tracking-wider text-pure-white truncate">
              {t.wiki.headerTitle}
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: t.navbar.home, href: homeHref },
              { label: t.navbar.wiki, href: wikiHref },
              { label: doc.meta.title },
            ]}
          />
        </div>
      </div>
      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
        <WikiDocsShell
          locale={locale}
          activeSlug={doc.meta.slug}
          articleMeta={doc.meta}
          categories={categories}
          navItems={navItems}
          toc={doc.toc}
          prev={prev}
          next={next}
        >
          <WikiMarkdownRenderer blocks={doc.blocks} />
        </WikiDocsShell>
      </main>
      <Footer />
    </div>
  );
}
