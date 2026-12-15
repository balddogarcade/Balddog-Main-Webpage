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

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams(): Array<{ slug: string }> {
  return WIKI_ARTICLES.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getWikiArticleBySlug(decodeURIComponent(slug));

  if (!article) {
    return {
      title: "Guía no encontrada",
      robots: { index: false, follow: false },
    };
  }

  const canonicalPath = `/wiki/${article.slug}/`;
  return {
    title: article.title,
    description: article.summary,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "article",
      title: `${article.title} | bald.dog ARCADE`,
      description: article.summary,
      url: `https://bald.dog${canonicalPath}`,
      publishedTime: article.updatedAt,
      modifiedTime: article.updatedAt,
    },
    twitter: {
      card: "summary_large_image",
      title: `${article.title} | bald.dog ARCADE`,
      description: article.summary,
    },
  };
}

export default async function WikiArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = getWikiArticleBySlug(decodeURIComponent(slug));

  if (!article) {
    notFound();
  }

  const pageUrl = `https://bald.dog/wiki/${article.slug}/`;
  const stepItems = article.sections.flatMap((s) => s.steps ?? []);

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Inicio",
        item: "https://bald.dog/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Wiki",
        item: "https://bald.dog/wiki/",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: article.title,
        item: pageUrl,
      },
    ],
  };

  const articleJsonLd =
    stepItems.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: article.title,
          description: article.summary,
          inLanguage: "es",
          step: stepItems.map((text, idx) => ({
            "@type": "HowToStep",
            position: idx + 1,
            text,
          })),
        }
      : {
          "@context": "https://schema.org",
          "@type": "TechArticle",
          headline: article.title,
          description: article.summary,
          dateModified: article.updatedAt,
          inLanguage: "es",
          author: {
            "@type": "Organization",
            name: "bald.dog ARCADE",
            url: "https://bald.dog",
          },
        };

  const faqJsonLd =
    article.faq && article.faq.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: article.faq.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer,
            },
          })),
        }
      : null;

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
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      <Navbar />
      <div className="border-b border-charcoal bg-pure-black">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Link
              href="/wiki"
              className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Wiki
            </Link>
            <span className="font-display text-sm font-bold uppercase tracking-wider text-pure-white truncate">
              {article.title}
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: "Inicio", href: "/" },
              { label: "Wiki", href: "/wiki" },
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
