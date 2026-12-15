import type { Metadata } from "next";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { PublicProfileLoader } from "@/components/public-profile-loader";

export function generateStaticParams(): Array<{ username: string }> {
  return [{ username: "_" }];
}

export const metadata: Metadata = {
  title: "Perfil Arcade",
  description:
    "Perfil público de jugador en bald.dog ARCADE: puntos globales, récords 1CC y repeticiones verificadas.",
  robots: { index: false, follow: true },
};

export default function UserProfilePage() {
  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <Navbar />
      <div className="flex-1">
        <PublicProfileLoader />
      </div>
      <Footer />
    </div>
  );
}
