import type { Metadata } from "next";
import { Navbar } from "@/components/navbar";
import { HomeLiveSections } from "@/components/home-live-sections";
import { DownloadSection } from "@/components/download-section";
import { Philosophy } from "@/components/philosophy";
import { Footer } from "@/components/footer";
import { getPublicArcadeStats } from "@/lib/arcade-stats";
import { isValidLocale, DEFAULT_LOCALE } from "@/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  return {
    alternates: {
      canonical: `/${locale}/`,
    },
  };
}

export default async function LocalizedHome() {
  const stats = await getPublicArcadeStats();

  return (
    <div className="flex min-h-screen flex-col bg-obsidian">
      <Navbar transparentOnTop />
      <main className="flex-1">
        <HomeLiveSections initialStats={stats} />
        <DownloadSection />
        <Philosophy />
      </main>
      <Footer />
    </div>
  );
}
