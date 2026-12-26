import type { Metadata } from "next";
import { Navbar } from "@/components/navbar";
import { HomeLiveSections } from "@/components/home-live-sections";
import { MobileWebSection } from "@/components/mobile-web-section";
import { Philosophy } from "@/components/philosophy";
import { Footer } from "@/components/footer";
import { getPublicArcadeStats } from "@/lib/arcade-stats";
import { getPublicGameSlugs } from "@/lib/games";
import { isValidLocale, DEFAULT_LOCALE, getDictionary } from "@/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const dict = getDictionary(locale);
  return {
    title: {
      absolute: dict.metadata.siteTitleDefault,
    },
    alternates: {
      canonical: `/${locale}/`,
      languages: {
        es: "/es/",
        en: "/en/",
        "x-default": "/es/",
      },
    },
  };
}

export default async function LocalizedHome() {
  const [stats, gameSlugs] = await Promise.all([
    getPublicArcadeStats(),
    getPublicGameSlugs(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-obsidian">
      <Navbar transparentOnTop />
      <main className="flex-1">
        <HomeLiveSections initialStats={stats} gameSlugs={gameSlugs} />
        <MobileWebSection />
        <Philosophy />
      </main>
      <Footer />
    </div>
  );
}
