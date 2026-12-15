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

  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <Navbar />
      <div className="flex-1">
        <GameDetailView game={game} />
      </div>
      <Footer />
    </div>
  );
}
