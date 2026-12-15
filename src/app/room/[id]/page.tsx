import type { Metadata } from "next";
import { LocaleRedirect } from "@/components/i18n/locale-redirect";

export function generateStaticParams(): Array<{ id: string }> {
  return [{ id: "_" }];
}

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function RoomMagicLinkRedirectPage() {
  return <LocaleRedirect />;
}
