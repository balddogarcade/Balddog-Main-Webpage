import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { CatalogGrid } from "@/components/games/catalog-grid";
import { getPublicCatalog } from "@/lib/games";

export const metadata: Metadata = {
  title: "Catálogo Arcade NeoGeo y CPS2 — Juega Gratis",
  description:
    "Explora el catálogo completo de clásicos arcade NeoGeo y CPS2 en bald.dog ARCADE. Juega gratis en Android o navegador con fichas técnicas, récords 1CC y netplay rollback.",
  alternates: {
    canonical: "/games/",
  },
  openGraph: {
    title: "Catálogo Arcade NeoGeo y CPS2 — Juega Gratis | bald.dog ARCADE",
    description:
      "Explora el catálogo completo de clásicos arcade NeoGeo y CPS2 en bald.dog ARCADE. Juega gratis en Android o navegador con fichas técnicas y netplay rollback.",
    url: "https://bald.dog/games/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Catálogo Arcade NeoGeo y CPS2 — Juega Gratis | bald.dog ARCADE",
    description:
      "Explora el catálogo completo de clásicos arcade NeoGeo y CPS2 en bald.dog ARCADE. Juega gratis en Android o navegador.",
  },
};

export default async function GamesCatalogPage() {
  const games = await getPublicCatalog();

  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <Navbar />
      <div className="border-b border-charcoal bg-pure-black">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver
            </Link>
            <span className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
              Catálogo Arcade
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: "Inicio", href: "/" },
              { label: "Catálogo" },
            ]}
          />
        </div>
      </div>
      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
        <Suspense fallback={null}>
          <CatalogGrid games={games} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
