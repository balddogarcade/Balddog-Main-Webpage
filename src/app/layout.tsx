import type { Metadata } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AnalyticsProvider } from "@/components/analytics-provider";
import { AuthProvider } from "@/components/auth/auth-context";
import { AuthModal } from "@/components/auth/auth-modal";
import { Web3Provider } from "@/components/web3/web3-provider";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://bald.dog"),
  title: {
    default: "bald.dog ARCADE — Arcade NeoGeo y CPS2 Gratis en Navegador | Netplay WebRTC",
    template: "%s | bald.dog ARCADE",
  },
  description:
    "Juega arcade clásico gratis directo en tu navegador. Emulación fiel NeoGeo y CPS2, Netplay Rollback cooperativo de 2 a 4 jugadores, salas en vivo y récords 1CC verificados por RAM.",
  applicationName: "bald.dog ARCADE",
  keywords: [
    "arcade",
    "neogeo",
    "cps2",
    "web arcade",
    "netplay webrtc",
    "rollback netplay",
    "1cc leaderboards",
    "perros calvos",
    "bald.dog",
    "retro gaming",
  ],
  authors: [{ name: "cjbaezilla", url: "https://github.com/balddogarcade" }],
  creator: "cjbaezilla",
  publisher: "bald.dog ARCADE",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/images/app-icon.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon.ico",
    apple: "/images/app-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "es_ES",
    url: "https://bald.dog",
    title: "bald.dog ARCADE — El patio de recreo de los perros calvos",
    description:
      "El patio de recreo de los perros calvos. Preservación arcade 100% web con emulación NeoGeo y CPS2, Netplay WebRTC y récords 1CC auditados.",
    siteName: "bald.dog ARCADE",
    images: [
      {
        url: "/images/brand-logo-arcade.webp",
        width: 1024,
        height: 1024,
        alt: "bald.dog ARCADE Logo Oficial",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "bald.dog ARCADE — El patio de recreo de los perros calvos",
    description:
      "El patio de recreo de los perros calvos. Preservación arcade pura en el navegador. Emulación fiel, leaderboards 1CC reales y netplay cooperativo WebRTC.",
    images: ["/images/brand-logo-arcade.webp"],
    creator: "@cjbaezilla",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased dark`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(location.pathname.startsWith('/en/'))document.documentElement.lang='en';}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-obsidian text-pure-white font-sans selection:bg-arcade-magenta/30 selection:text-pure-white">
        <AnalyticsProvider />
        <Web3Provider>
          <AuthProvider>
            {children}
            <AuthModal />
          </AuthProvider>
        </Web3Provider>
      </body>
    </html>
  );
}
