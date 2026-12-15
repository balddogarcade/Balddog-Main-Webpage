import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { WikiBrowser } from "@/components/wiki-browser";

export const metadata: Metadata = {
  title: "Wiki y Guías — Cómo Jugar Arcade Gratis en Android",
  description:
    "Guía oficial de bald.dog ARCADE: cómo instalar gratis en Android, configurar controles, jugar Netplay Rollback y verificar récords 1CC.",
  alternates: {
    canonical: "/wiki/",
  },
  openGraph: {
    title: "Wiki y Guías — Cómo Jugar Arcade Gratis en Android | bald.dog ARCADE",
    description:
      "Guía oficial de bald.dog ARCADE: instalación gratis en Android, Netplay Rollback, controles y récords 1CC verificados.",
    url: "https://bald.dog/wiki/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Wiki y Guías — Cómo Jugar Arcade Gratis en Android | bald.dog ARCADE",
    description:
      "Guía oficial de bald.dog ARCADE: instalación gratis en Android, Netplay Rollback, controles y récords 1CC verificados.",
  },
};

const wikiFaqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "¿Cómo instalar bald.dog ARCADE en Android gratis?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Descarga el archivo APK oficial desde https://bald.dog/#descargar, ábrelo en tu dispositivo Android 8.0+ y permite la instalación desde tu navegador.",
      },
    },
    {
      "@type": "Question",
      name: "¿Cómo jugar arcade cooperativo online en Android con rollback netplay?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Entra a Salas en Vivo en bald.dog o dentro de la app, escanea el código QR de una sala abierta o crea una sala desde tu biblioteca y compártela con tu compañero.",
      },
    },
    {
      "@type": "Question",
      name: "¿Qué es un 1CC en arcade y cómo se verifican los récords?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "1CC (One Credit Clear) significa avanzar o completar un juego con un solo crédito. bald.dog ARCADE audita en tiempo real la memoria RAM del emulador y graba la repetición cuadro a cuadro para evitar trampas.",
      },
    },
  ],
};

const wikiHowToJsonLd = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: "Cómo instalar y empezar a jugar en bald.dog ARCADE para Android",
  description:
    "Pasos para instalar el APK oficial de bald.dog ARCADE en Android y jugar clásicos NeoGeo y CPS2 con netplay rollback.",
  inLanguage: "es",
  step: [
    {
      "@type": "HowToStep",
      position: 1,
      name: "Descargar APK",
      text: "Descarga el archivo APK más reciente desde la sección Instalar App en https://bald.dog/.",
    },
    {
      "@type": "HowToStep",
      position: 2,
      name: "Instalar en Android",
      text: "Abre el archivo APK descargado y habilita la instalación desde orígenes desconocidos si Android lo solicita.",
    },
    {
      "@type": "HowToStep",
      position: 3,
      name: "Elegir juego o sala en vivo",
      text: "Abre bald.dog ARCADE, descarga el juego que quieras del catálogo o escanea un código QR de Salas en Vivo para jugar en cooperativo.",
    },
  ],
};

export default function WikiPage() {
  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(wikiFaqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(wikiHowToJsonLd) }}
      />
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
              Wiki
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: "Inicio", href: "/" },
              { label: "Wiki" },
            ]}
          />
        </div>
      </div>
      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
        <Suspense fallback={null}>
          <WikiBrowser />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
