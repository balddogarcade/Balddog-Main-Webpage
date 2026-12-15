import type { Metadata } from "next";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ReplayDetailLoader } from "@/components/replays/replay-detail-loader";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  LOCALES,
  type Locale,
} from "@/i18n";

export function generateStaticParams(): Array<{ locale: Locale; id: string }> {
  return LOCALES.map((locale) => ({ locale, id: "_" }));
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
    title: t.replays.pageTitle,
    description: t.replays.pageDescription,
    robots: { index: false, follow: true },
  };
}

export default function LocalizedReplayDetailPage() {
  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <Navbar />
      <div className="flex-1">
        <ReplayDetailLoader />
      </div>
      <Footer />
    </div>
  );
}
