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
      url: `https://bald.dog/${rawLocale}/`,
      title: dict.metadata.ogTitle,
      description: dict.metadata.ogDescription,
      siteName: dict.common.brandName,
      images: [
        {
          url: "/images/brand-logo-arcade.webp",
          width: 1024,
          height: 1024,
          alt: dict.metadata.ogLogoAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: dict.metadata.twitterTitle,
      description: dict.metadata.twitterDescription,
      images: ["/images/brand-logo-arcade.webp"],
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
    "@type": "MobileApplication",
    name: dictionary.common.brandName,
    inLanguage: locale,
    operatingSystem: "Android 8.0+",
    applicationCategory: "GameApplication",
    description: dictionary.metadata.jsonLdDescription,
    downloadUrl:
      "https://github.com/balddogarcade/Balddog-Android-App/releases/latest",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    author: {
      "@type": "Organization",
      name: dictionary.common.brandName,
      url: "https://bald.dog",
    },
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
