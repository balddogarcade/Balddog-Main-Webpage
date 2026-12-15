import type { Metadata } from "next";
import { LocaleRedirect } from "@/components/i18n/locale-redirect";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  alternates: {
    canonical: "/es/wiki/",
  },
};

export default function WikiRedirectPage() {
  return <LocaleRedirect targetPath="/wiki/" />;
}
