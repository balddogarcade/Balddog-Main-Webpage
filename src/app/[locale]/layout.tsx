import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LocaleProvider } from "@/components/i18n/locale-context";
import {
  getDictionary,
  isValidLocale,
  LOCALES,
  LOCALE_META,
  type Locale,
} from "@/i18n";

export function generateStaticParams(): Array<{ locale: Locale }> {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) return {};
  const dict = getDictionary(rawLocale);
  const meta = LOCALE_META[rawLocale];

  return {
    title: {
      default: dict.metadata.siteTitleDefault,
      template: dict.metadata.siteTitleTemplate,
    },
    description: dict.metadata.siteDescription,
    openGraph: {
      type: "website",
      locale: meta.ogLocale,
      alternateLocale: rawLocale === "es" ? ["en_US"] : ["es_ES"],
      url: `https://bald.dog/${rawLocale}/`,
      title: dict.metadata.ogTitle,
      description: dict.metadata.ogDescription,
      siteName: dict.common.brandName,
      images: [
        {
          url: "/images/og-default.png",
          width: 1200,
          height: 630,
          alt: dict.metadata.ogLogoAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: dict.metadata.twitterTitle,
      description: dict.metadata.twitterDescription,
      images: ["/images/og-default.png"],
      site: "@BaldDogArcade",
      creator: "@cjbaezilla",
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://bald.dog/#organization",
        name: dictionary.common.brandName,
        url: "https://bald.dog",
        logo: "https://bald.dog/images/brand-logo-arcade.webp",
        sameAs: [
          "https://discord.gg/wrN9KRvubj",
          "https://github.com/balddogarcade/",
          "https://x.com/BaldDogArcade",
          "https://www.youtube.com/@BaldDogArcade",
        ],
      },
      {
        "@type": "WebSite",
        "@id": "https://bald.dog/#website",
        name: dictionary.common.brandName,
        url: `https://bald.dog/${locale}/`,
        inLanguage: locale,
        publisher: { "@id": "https://bald.dog/#organization" },
        potentialAction: {
          "@type": "SearchAction",
          target: `https://bald.dog/${locale}/games/?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "WebApplication",
        "@id": `https://bald.dog/${locale}/#webapp`,
        name: dictionary.common.brandName,
        url: `https://bald.dog/${locale}/`,
        inLanguage: locale,
        operatingSystem: "Any (Web Browser)",
        browserRequirements: "WebAssembly, WebRTC",
        applicationCategory: "GameApplication",
        description: dictionary.metadata.jsonLdDescription,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        author: { "@id": "https://bald.dog/#organization" },
      },
    ],
  };

  return (
    <LocaleProvider locale={locale} dictionary={dictionary}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </LocaleProvider>
  );
}
