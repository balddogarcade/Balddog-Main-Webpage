import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Gamepad2 } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { GameDetailView } from "@/components/games/game-detail-view";
import { GameDetailLoader } from "@/components/games/game-detail-loader";
import { getPublicCatalog, getPublicGameBySlug } from "@/lib/games";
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

export async function generateStaticParams(): Promise<
  Array<{ locale: Locale; slug: string }>
> {
  const games = await getPublicCatalog();
  const slugs = games
    .map((g) => g.slug)
    .filter((s): s is string => Boolean(s && s !== "_"));
  const allSlugs = ["_", ...slugs];

  return LOCALES.flatMap((locale) =>
    allSlugs.map((slug) => ({ locale, slug })),
  );
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = getDictionary(locale);
  const decoded = decodeURIComponent(slug);

  if (decoded === "_") {
    return {
      title: t.games.metaDetailGenericTitle,
      description: t.games.metaDetailGenericDesc,
      robots: { index: false, follow: false },
    };
  }

  const game = await getPublicGameBySlug(decoded);
  if (!game) {
    return {
      title: t.games.notFoundTitle,
      robots: { index: false, follow: false },
    };
  }

  const encodedSlug = encodeURIComponent(game.slug);
  const canonicalPath = `/${locale}/games/${encodedSlug}/`;
  const desc = [game.manufacturer, game.year, game.genre].filter(Boolean).join(" • ");
  const fullDesc =
    locale === "en"
      ? desc
        ? `${desc}. Play ${game.title} free in your browser with WebRTC Rollback Netplay and verified 1CC records on bald.dog ARCADE.`
        : `Play ${game.title} free in your browser. Technical specs, gallery, WebRTC Rollback Netplay, and verified 1CC records on bald.dog ARCADE.`
      : desc
        ? `${desc}. Juega ${game.title} gratis en tu navegador con Netplay Rollback WebRTC y récords 1CC verificados en bald.dog ARCADE.`
        : `Juega ${game.title} gratis en tu navegador. Ficha técnica, galería, Netplay Rollback WebRTC y récords 1CC verificados en bald.dog ARCADE.`;

  const normalizeAbs = (url: string | null | undefined) =>
    url && url.startsWith("/") ? `https://bald.dog${url}` : url ?? undefined;
  const ogCoverUrl = normalizeAbs(game.cover_url);
  return {
    title: `${game.title} — ${t.games.metaDetailTitleSuffix}`,
    description: fullDesc,
    alternates: {
      canonical: canonicalPath,
      languages: {
        es: `/es/games/${encodedSlug}/`,
        en: `/en/games/${encodedSlug}/`,
        "x-default": `/es/games/${encodedSlug}/`,
      },
    },
    openGraph: {
      title: `${game.title} | ${t.common.brandName}`,
      description: fullDesc,
      url: `https://bald.dog${canonicalPath}`,
      ...(ogCoverUrl ? { images: [{ url: ogCoverUrl, alt: game.title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${game.title} | ${t.common.brandName}`,
      description: fullDesc,
      ...(ogCoverUrl ? { images: [ogCoverUrl] } : {}),
    },
  };
}

export default async function LocalizedGameDetailPage({ params }: PageProps) {
  const { locale: rawLocale, slug } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = getDictionary(locale);
  const decoded = decodeURIComponent(slug);

  if (decoded === "_") {
    return (
      <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
        <Navbar />
        <div className="flex-1">
          <GameDetailLoader />
        </div>
        <Footer />
      </div>
    );
  }

  const game = await getPublicGameBySlug(decoded);

  if (!game) {
    return (
      <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-20">
          <div className="max-w-md w-full bg-carbon border border-charcoal p-6 text-center space-y-4 rounded-none">
            <div className="mx-auto h-12 w-12 bg-obsidian border border-steel flex items-center justify-center rounded-none">
              <Gamepad2 className="h-6 w-6 text-muted-gray" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-xl font-bold text-pure-white">
                {t.games.notFoundTitle}
              </h1>
              <p className="text-xs font-mono text-muted-gray">
                {t.games.notFoundDescriptionPrefix} &ldquo;{decoded}&rdquo;.
              </p>
            </div>
            <Link
              href={localizePath("/games", locale)}
              className="inline-flex items-center gap-2 bg-pure-white text-pure-black px-4 py-2 font-display text-xs font-bold uppercase tracking-wider hover:bg-silver-gray transition-colors rounded-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.games.backToCatalog}
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const encodedSlug = encodeURIComponent(game.slug);
  const canonicalUrl = `https://bald.dog/${locale}/games/${encodedSlug}/`;
  const rawCoverImage =
    game.cover_url ||
    game.url_image_title ||
    game.url_image_ingame ||
    "https://bald.dog/images/brand-logo-arcade.webp";
  const coverImage = rawCoverImage.startsWith("/")
    ? `https://bald.dog${rawCoverImage}`
    : rawCoverImage;

  const videoGameJsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: game.title,
    url: canonicalUrl,
    image: coverImage,
    description:
      [game.manufacturer, game.year, game.genre].filter(Boolean).join(" • ") ||
      `${game.title} — ${t.common.brandName}`,
    ...(game.genre ? { genre: game.genre } : {}),
    ...(game.year ? { datePublished: String(game.year) } : {}),
    ...(game.manufacturer
      ? {
          publisher: {
            "@type": "Organization",
            name: game.manufacturer,
          },
        }
      : {}),
    gamePlatform: ["Web Browser", "WebAssembly", game.system].filter(Boolean),
    playMode: game.is_coop ? ["SinglePlayer", "CoOp", "MultiPlayer"] : ["SinglePlayer"],
    applicationCategory: "Game",
    operatingSystem: "Any (Web Browser)",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
    },
  };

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
        name: t.navbar.catalog,
        item: `https://bald.dog/${locale}/games/`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: game.title,
        item: canonicalUrl,
      },
    ],
  };

  const videoObjectJsonLd = game.youtube_video_id
    ? {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: `${game.title} — Gameplay Arcade (${game.system})`,
        description: `${game.title} (${game.system}${game.year ? `, ${game.year}` : ""}) — ${t.common.brandName}.`,
        thumbnailUrl: `https://i.ytimg.com/vi/${game.youtube_video_id}/hqdefault.jpg`,
        embedUrl: `https://www.youtube.com/embed/${game.youtube_video_id}`,
        contentUrl: `https://www.youtube.com/watch?v=${game.youtube_video_id}`,
        uploadDate: game.created_at
          ? new Date(game.created_at).toISOString()
          : "2026-11-28T00:00:00Z",
      }
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(videoGameJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {videoObjectJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(videoObjectJsonLd) }}
        />
      )}
      <Navbar />
      <div className="flex-1">
        <GameDetailView game={game} />
      </div>
      <Footer />
    </div>
  );
}
