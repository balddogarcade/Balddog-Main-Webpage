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
  const canonical = `/${locale}/privacy/`;

  return {
    title: isEn ? "Privacy Policy" : "Política de Privacidad",
    description: isEn
      ? "Privacy policy and offline-first commitment for bald.dog ARCADE."
      : "Política de privacidad y compromiso offline-first de bald.dog ARCADE.",
    alternates: {
      canonical,
      languages: {
        es: "/es/privacy/",
        en: "/en/privacy/",
        "x-default": "/es/privacy/",
      },
    },
  };
}

export default async function LocalizedPrivacyPage({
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
              {isEn ? "PRIVACY & LEAST PRIVILEGE" : "PRIVACIDAD & PRIVILEGIOS MÍNIMOS"}
            </Badge>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-pure-white">
              {isEn ? "Privacy Policy" : "Política de Privacidad"}
            </h1>
            <p className="text-xs font-mono text-muted-gray">
              {isEn
                ? "Last updated: November 2026 • Mobile app: dog.bald.arcade"
                : "Última actualización: Noviembre 2026 • Aplicación móvil: dog.bald.arcade"}
            </p>
          </div>

          <div className="space-y-6 text-sm text-silver-gray leading-relaxed font-sans">
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-pure-white">
                {isEn
                  ? "1. Zero Telemetry Commitment"
                  : "1. Compromiso de Cero Telemetría"}
              </h2>
              <p>
                {isEn ? (
                  <>
                    <strong>bald.dog ARCADE</strong> is built under a strict{" "}
                    <em>offline-first</em> philosophy. We do not collect, sell,
                    store, or transmit personally identifiable data, advertising
                    IDs (GAID), or usage profiles to any corporate server or
                    analytics broker.
                  </>
                ) : (
                  <>
                    <strong>bald.dog ARCADE</strong> está diseñado bajo una
                    estricta filosofía <em>offline-first</em>. No recopilamos,
                    no vendemos, no almacenamos ni transmitimos datos personales
                    identificables, identificadores publicitarios (GAID) ni
                    perfiles de uso a ningún servidor corporativo ni a
                    intermediarios de analítica.
                  </>
                )}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-pure-white">
                {isEn
                  ? "2. Local Device Storage"
                  : "2. Almacenamiento Local en tu Dispositivo"}
              </h2>
              <p>
                {isEn
                  ? "All game images (ROMs), save states, local score logs, and controller configurations stay exclusively inside your Android device's isolated Scoped Storage. You have full control to back up or delete this data at any time."
                  : "Todas las imágenes de juegos (ROMs), archivos de guardado (save states), registros de puntajes locales y configuraciones de controles permanecen exclusivamente dentro del almacenamiento aislado de tu propio teléfono móvil Android (Scoped Storage). Tienes control total para respaldar o eliminar estos datos en cualquier momento."}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-pure-white">
                {isEn
                  ? "3. Network Connections & Multiplayer (Netplay)"
                  : "3. Conexiones de Red y Multijugador (Netplay)"}
              </h2>
              <p>
                {isEn
                  ? "Internet access in the app is strictly limited to:"
                  : "El acceso a internet en la aplicación se limita exclusivamente a:"}
              </p>
              <ul className="list-disc pl-5 space-y-1 text-muted-gray">
                <li>
                  {isEn
                    ? "Optional download of arcade ROM files from the decentralized IPFS network (Pinata Gateway) with local integrity verification (SHA-256/CRC32)."
                    : "Descarga opcional de archivos ROM arcade desde la red descentralizada IPFS (Pinata Gateway) con verificación local de integridad (SHA-256/CRC32)."}
                </li>
                <li>
                  {isEn
                    ? "Peer-to-peer (P2P) connections between player devices when creating or joining co-op multiplayer rooms. Gameplay sessions are neither recorded nor monitored."
                    : "Conexión punto a punto (P2P) entre dispositivos de jugadores al crear o ingresar a salas cooperativas multijugador. No se graban ni se monitorean las sesiones de juego."}
                </li>
                <li>
                  {isEn
                    ? "Voluntary submission of certified 1CC records to the global Supabase leaderboard when the user chooses to share their score."
                    : "Envío voluntario de récords 1CC certificados al leaderboard global de Supabase cuando el usuario decide compartir su puntuación."}
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-pure-white">
                {isEn
                  ? "4. Operating System Permissions"
                  : "4. Permisos del Sistema Operativo"}
              </h2>
              <p>
                {isEn
                  ? "The app only requests permissions strictly required to function (local storage access to load games and Bluetooth for physical controllers). We never request access to contacts, camera, microphone, or geolocation."
                  : "La aplicación solo solicita los permisos estrictamente necesarios para su funcionamiento (acceso a almacenamiento local para cargar partidas y Bluetooth para mandos físicos). Nunca se solicita acceso a contactos, cámara, micrófono ni geolocalización."}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-pure-white">
                {isEn ? "5. Contact" : "5. Contacto"}
              </h2>
              <p>
                {isEn
                  ? "For any questions about our privacy architecture or source code, you can audit the open-source repository on GitHub: "
                  : "Para cualquier inquietud sobre la arquitectura de privacidad o el código fuente, puedes auditar el repositorio abierto en GitHub: "}
                <a
                  href="https://github.com/balddogarcade/Balddog-Android-App"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-arcade-magenta hover:underline"
                >
                  github.com/balddogarcade/Balddog-Android-App
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
