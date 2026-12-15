import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Badge } from "@/components/ui/badge";
import { DEFAULT_LOCALE, isValidLocale, localizePath } from "@/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const isEn = locale === "en";
  const canonical = `/${locale}/terms/`;

  return {
    title: isEn ? "Terms of Service" : "Términos de Servicio",
    description: isEn
      ? "Terms of use and arcade preservation legal notice for bald.dog ARCADE."
      : "Términos de uso y aviso legal de preservación arcade para bald.dog ARCADE.",
    alternates: {
      canonical,
      languages: {
        es: "/es/terms/",
        en: "/en/terms/",
        "x-default": "/es/terms/",
      },
    },
  };
}

export default async function LocalizedTermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const isEn = locale === "en";
  const homeHref = localizePath("/", locale);

  return (
    <div className="flex min-h-screen flex-col bg-obsidian">
      <Navbar />
      <main className="flex-1 py-16 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl space-y-8">
          <Link
            href={homeHref}
            className="inline-flex items-center gap-2 text-xs font-mono text-silver-gray hover:text-pure-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isEn ? "Back to home" : "Volver a la portada"}</span>
          </Link>

          <div className="space-y-3 border-b border-charcoal/80 pb-6">
            <Badge variant="mono">
              {isEn ? "LEGAL FRAMEWORK & LICENSES" : "MARCO LEGAL & LICENCIAS"}
            </Badge>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-pure-white">
              {isEn
                ? "Terms of Service & Legal Notice"
                : "Términos de Servicio y Aviso Legal"}
            </h1>
            <p className="text-xs font-mono text-muted-gray">
              {isEn ? "Version 1.0 • November 2026" : "Versión 1.0 • Noviembre 2026"}
            </p>
          </div>

          <div className="space-y-6 text-sm text-silver-gray leading-relaxed font-sans">
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-pure-white">
                {isEn
                  ? "1. Nature and Purpose of the Software"
                  : "1. Naturaleza y Propósito del Software"}
              </h2>
              <p>
                {isEn ? (
                  <>
                    <strong>bald.dog ARCADE</strong> is an open-source emulation
                    frontend developed for historical research, cultural
                    preservation of arcade software, and compatibility with
                    independent / homebrew games created for classic platforms
                    (such as SNK NeoGeo and Capcom CPS1/2).
                  </>
                ) : (
                  <>
                    <strong>bald.dog ARCADE</strong> es un frontend de emulación
                    de código abierto desarrollado para propósitos de
                    investigación histórica, preservación cultural del software
                    de recreativas y compatibilidad con juegos independientes /
                    homebrew creados para plataformas clásicas (como SNK NeoGeo
                    y Capcom CPS1/2).
                  </>
                )}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-pure-white">
                {isEn
                  ? "2. Intellectual Property and ROMs"
                  : "2. Propiedad Intelectual y ROMs"}
              </h2>
              <p>
                {isEn ? (
                  <>
                    bald.dog ARCADE does <strong>NOT</strong> host or distribute
                    copyrighted commercial software without authorization. All
                    trademarks, system names, and intellectual properties belong
                    to their respective manufacturers (SNK, Capcom, etc.). It is
                    the user&apos;s sole responsibility to hold legitimate backup
                    copies of any games they run in the emulator in accordance
                    with applicable local laws.
                  </>
                ) : (
                  <>
                    bald.dog ARCADE <strong>NO</strong> aloja ni distribuye
                    software comercial protegido por derechos de autor sin
                    autorización. Todas las marcas registradas, nombres de
                    sistemas y propiedades intelectuales pertenecen a sus
                    respectivos fabricantes (SNK, Capcom, etc.). Es
                    responsabilidad exclusiva del usuario disponer de copias de
                    seguridad legítimas de los juegos que decida ejecutar en el
                    emulador conforme a las leyes aplicables en su territorio.
                  </>
                )}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-pure-white">
                {isEn
                  ? "3. Open-Source Licensing"
                  : "3. Licenciamiento de Código Abierto"}
              </h2>
              <p>
                {isEn
                  ? "The frontend source code and native modules are distributed under the GNU General Public License (GPL-3.0). You have the right to inspect, compile, modify, and fork the source code in accordance with the terms of that license."
                  : "El código del frontend y los módulos nativos se distribuyen bajo la Licencia Pública General GNU (GPL-3.0). Tienes derecho a inspeccionar, compilar, modificar y bifurcar el código fuente de acuerdo con los términos de dicha licencia."}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-pure-white">
                {isEn ? "4. Disclaimer of Warranties" : "4. Exención de Garantías"}
              </h2>
              <p>
                {isEn
                  ? 'The software is provided "AS IS", without express or implied warranties of uninterrupted operation across all existing Android devices. The bald.dog ARCADE team is not liable for damages or data loss resulting from improper use of the software.'
                  : 'El software se proporciona "tal cual" (AS IS), sin garantías explícitas ni implícitas de funcionamiento ininterrumpido en todos los dispositivos Android existentes. El equipo de bald.dog ARCADE no se hace responsable por daños o pérdidas de datos derivados del uso indebido del software.'}
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
