import type { Metadata } from "next";
import { LocaleRedirect } from "@/components/i18n/locale-redirect";

export function generateStaticParams(): Array<{ username: string }> {
  return [{ username: "_" }];
}

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function UserProfileRedirectPage() {
  return <LocaleRedirect />;
}
