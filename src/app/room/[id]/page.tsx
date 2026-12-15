import type { Metadata } from "next";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { RoomMagicLinkView } from "@/components/room-magic-link-view";

export function generateStaticParams(): Array<{ id: string }> {
  return [{ id: "_" }];
}

export const metadata: Metadata = {
  title: "Unirse a Sala",
  description:
    "Abre esta sala en bald.dog ARCADE para Android o descarga la app oficial.",
  robots: { index: false, follow: true },
};

export default function RoomMagicLinkPage() {
  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <Navbar />
      <RoomMagicLinkView />
      <Footer />
    </div>
  );
}
