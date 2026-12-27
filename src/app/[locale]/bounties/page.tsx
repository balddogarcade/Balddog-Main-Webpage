import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { LegacyTabRedirect } from "@/components/games/legacy-tab-redirect";
import { DEFAULT_LOCALE, getDictionary, isValidLocale, localizePath } from "@/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = isValidLocale(raw) ? raw : DEFAULT_LOCALE;
  const isEn = locale === "en";
  const title = "Bounties";
  const description = isEn
    ? "Browse community-funded Arcade Points (AP) bounties with automatic escrow and 5% deflationary burn."
    : "Explora recompensas comunitarias en Arcade Points (AP) con escrow automático y quema deflacionaria del 5%.";
  const ogImage = `https://bald.dog/api/og?type=bounty&title=${encodeURIComponent(isEn ? "Community Bounties" : "Bounties Comunitarios")}&subtitle=${encodeURIComponent(isEn ? "95% payout · 5% burned" : "95% premio · 5% quema")}&tag=BALD.DOG%2FBOUNTIES`;
  return {
    title,
    description,
    alternates: {
      canonical: `/${locale}/bounties/`,
      languages: { es: "/es/bounties/", en: "/en/bounties/", "x-default": "/es/bounties/" },
    },
    openGraph: { title, description, images: [{ url: ogImage, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [ogImage] },
  };
}

export default async function BountiesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = isValidLocale(raw) ? raw : DEFAULT_LOCALE;
  const t = getDictionary(locale);
  const homeHref = localizePath("/", locale);
  const sectionTitle = "Bounties";

  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <Navbar />
      <div className="border-b border-charcoal bg-pure-black">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Link
              href={homeHref}
              className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.common.back}
            </Link>
            <span className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
              {sectionTitle}
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: t.navbar.home, href: homeHref },
              { label: sectionTitle },
            ]}
          />
        </div>
      </div>
      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
        <LegacyTabRedirect locale={locale} targetPath="/games/bounties" />
      </main>
      <Footer />
    </div>
  );
}
