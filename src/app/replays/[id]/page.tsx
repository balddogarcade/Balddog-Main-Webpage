import type { Metadata } from "next";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ReplayDetailLoader } from "@/components/replays/replay-detail-loader";

export function generateStaticParams(): Array<{ id: string }> {
  return [{ id: "_" }];
}

export const metadata: Metadata = {
  title: "Repetición Arcade",
  description:
    "Reproduce repeticiones verificadas 1CC de bald.dog ARCADE directamente en tu navegador.",
  robots: { index: false, follow: true },
};

export default function ReplayDetailPage() {
  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <Navbar />
      <div className="flex-1">
        <ReplayDetailLoader />
      </div>
      <Footer />
    </div>
  );
}
