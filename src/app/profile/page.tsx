import type { Metadata } from "next";
import { LocaleRedirect } from "@/components/i18n/locale-redirect";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ProfileRedirectPage() {
  return <LocaleRedirect targetPath="/profile/" />;
}
