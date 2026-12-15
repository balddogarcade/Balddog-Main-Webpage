import type { Metadata } from "next";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { PublicProfileLoader } from "@/components/public-profile-loader";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  LOCALES,
  type Locale,
} from "@/i18n";

export function generateStaticParams(): Array<{
  locale: Locale;
  username: string;
}> {
  return LOCALES.map((locale) => ({ locale, username: "_" }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = getDictionary(locale);

  return {
    title: t.profile.publicMetaTitle,
    description: t.profile.publicMetaDescription,
    robots: { index: false, follow: true },
  };
}

export default function LocalizedUserProfilePage() {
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
