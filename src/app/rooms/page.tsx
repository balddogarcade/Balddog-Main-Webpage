import type { Metadata } from "next";
import { LocaleRedirect } from "@/components/i18n/locale-redirect";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  alternates: {
    canonical: "/es/rooms/",
  },
};

export default function RoomsRedirectPage() {
  return <LocaleRedirect targetPath="/rooms/" />;
}
