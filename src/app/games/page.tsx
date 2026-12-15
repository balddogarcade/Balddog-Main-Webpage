import type { Metadata } from "next";
import { LocaleRedirect } from "@/components/i18n/locale-redirect";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  alternates: {
    canonical: "/es/games/",
  },
};

export default function GamesRedirectPage() {
  return <LocaleRedirect targetPath="/games/" />;
}
