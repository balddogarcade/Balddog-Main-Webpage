import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Gamepad2 } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { GameDetailView } from "@/components/games/game-detail-view";
import { GameDetailLoader } from "@/components/games/game-detail-loader";
import { getPublicCatalog, getPublicGameBySlug } from "@/lib/games";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const games = await getPublicCatalog();
  const slugs = games
    .map((g) => g.slug)
    .filter((s): s is string => Boolean(s && s !== "_"));
  return [{ slug: "_" }, ...slugs.map((slug) => ({ slug }))];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  if (decoded === "_") {
    return {
      title: "Ficha Técnica",
      description: "Ficha técnica, galería e historia arcade en bald.dog ARCADE.",
      robots: { index: false, follow: false },
    };
  }
  const game = await getPublicGameBySlug(decoded);

  if (!game) {
    return {
      title: "Juego no encontrado",
      robots: { index: false, follow: false },
    };
  }

  const desc = [game.manufacturer, game.year, game.genre].filter(Boolean).join(" • ");
  const fullDesc = desc
    ? `${desc}. Juega ${game.title} gratis en Android o navegador con Netplay Rollback y récords 1CC verificados en bald.dog ARCADE.`
    : `Juega ${game.title} gratis en Android o navegador. Ficha técnica, galería, Netplay Rollback y récords 1CC verificados en bald.dog ARCADE.`;
  const canonicalPath = `/games/${encodeURIComponent(game.slug)}/`;

  return {
    title: `${game.title} — Jugar Gratis en Android y Récords 1CC`,
    description: fullDesc,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: `${game.title} | bald.dog ARCADE`,
      description: fullDesc,
      url: `https://bald.dog${canonicalPath}`,
      ...(game.cover_url ? { images: [{ url: game.cover_url, alt: game.title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${game.title} | bald.dog ARCADE`,
      description: fullDesc,
      ...(game.cover_url ? { images: [game.cover_url] } : {}),
    },
  };
}

export default async function GameDetailPage({ params }: PageProps) {
  const { slug } = await params;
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
                Juego no encontrado
              </h1>
              <p className="text-xs font-mono text-muted-gray">
                No existe una ROM registrada con el identificador &ldquo;{decoded}&rdquo;.
              </p>
            </div>
            <Link
              href="/games"
              className="inline-flex items-center gap-2 bg-pure-white text-pure-black px-4 py-2 font-display text-xs font-bold uppercase tracking-wider hover:bg-silver-gray transition-colors rounded-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al catálogo
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const canonicalUrl = `https://bald.dog/games/${encodeURIComponent(game.slug)}/`;
  const coverImage =
    game.cover_url ||
    game.url_image_title ||
    game.url_image_ingame ||
    "https://bald.dog/images/brand-logo-arcade.webp";

  const videoGameJsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: game.title,
    url: canonicalUrl,
    image: coverImage,
    description:
      [game.manufacturer, game.year, game.genre].filter(Boolean).join(" • ") ||
      `Juega ${game.title} gratis en Android o navegador en bald.dog ARCADE.`,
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
    gamePlatform: ["Android", "WebAssembly", game.system].filter(Boolean),
    applicationCategory: "Game",
    operatingSystem: "Android 8.0+, Web",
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
        name: "Inicio",
        item: "https://bald.dog/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Catálogo",
        item: "https://bald.dog/games/",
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
        description: `Video gameplay de ${game.title} (${game.system}${game.year ? `, ${game.year}` : ""}) disponible en bald.dog ARCADE.`,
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
