import type { Metadata } from "next";
import { Navbar } from "@/components/navbar";
import { HomeLiveSections } from "@/components/home-live-sections";
import { DownloadSection } from "@/components/download-section";
import { Philosophy } from "@/components/philosophy";
import { Footer } from "@/components/footer";
import { getPublicArcadeStats } from "@/lib/arcade-stats";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default async function Home() {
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
