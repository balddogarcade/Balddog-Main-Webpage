import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { OpenRoomsBoard } from "@/components/open-rooms-board";

export const metadata: Metadata = {
  title: "Salas Abiertas en Vivo — Netplay Rollback",
  description:
    "Únete gratis a salas multijugador abiertas con Netplay Rollback en tiempo real. Escanea el código QR y juega cooperativo desde Android.",
  alternates: {
    canonical: "/rooms/",
  },
  openGraph: {
    title: "Salas Abiertas en Vivo — Netplay Rollback | bald.dog ARCADE",
    description:
      "Únete gratis a salas multijugador abiertas con Netplay Rollback en tiempo real desde Android.",
    url: "https://bald.dog/rooms/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Salas Abiertas en Vivo — Netplay Rollback | bald.dog ARCADE",
    description:
      "Únete gratis a salas multijugador abiertas con Netplay Rollback en tiempo real desde Android.",
  },
};

export default function RoomsPage() {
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
              Salas en Vivo
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: "Inicio", href: "/" },
              { label: "Salas en Vivo" },
            ]}
          />
        </div>
      </div>
      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
        <OpenRoomsBoard />
      </main>
      <Footer />
    </div>
  );
}
