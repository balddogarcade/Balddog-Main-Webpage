"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { ArrowUpRight, Package } from "lucide-react";
import {
  AlternativeToIcon,
  DiscordIcon,
  GithubIcon,
  InstagramIcon,
  ItchIoIcon,
  RedditIcon,
  XIcon,
  YoutubeIcon,
} from "@/components/icons";
import { useAuth } from "@/components/auth/auth-context";
import { TrackedLink } from "@/components/tracked-link";

const BugReportModal = dynamic(
  () => import("@/components/bug-report-modal").then((m) => m.BugReportModal),
  { ssr: false }
);

const ContactModal = dynamic(
  () => import("@/components/contact-modal").then((m) => m.ContactModal),
  { ssr: false }
);
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";

export function Footer() {
  const { locale, t } = useTranslation();
  const { user, openAuthModal } = useAuth();
  const [isBugModalOpen, setIsBugModalOpen] = React.useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = React.useState(false);

  const handleReportBugClick = () => {
    if (!user) {
      openAuthModal("login", "footer_bug_report");
      return;
    }
    setIsBugModalOpen(true);
  };
  const homeHref = localizePath("/", locale);
  const statsHref = localizePath("/#stats", locale);
  const topDownloadsHref = localizePath("/#top-downloads", locale);
  const mobileHref = localizePath("/#mobile", locale);
  const philosophyHref = localizePath("/#philosophy", locale);
  const privacyHref = localizePath("/wiki/politica-de-privacidad", locale);
  const termsHref = localizePath("/wiki/terminos-de-servicio", locale);
  const gplHref = localizePath("/wiki/licencia-gpl-3", locale);
  return (
    <footer className="relative overflow-hidden border-t border-charcoal/80 bg-carbon text-silver-gray font-sans">
      {/* Background image + dark overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0"
      >
        <Image
          src="/images/bg_footer.webp"
          alt=""
          fill
          unoptimized
          loading="lazy"
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0 bg-obsidian/80"
      />

      <div className="relative z-10 mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-14 lg:py-16">
        
        {/* Community Callout */}
        <div className="mb-12 border border-charcoal bg-obsidian p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-display font-bold uppercase tracking-widest text-arcade-magenta">
              <span className="h-1.5 w-1.5 bg-arcade-magenta" />
              <span>{t.footer.communityBadge}</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-pure-white tracking-tight">
              {t.footer.communityHeading}
            </h3>
            <p className="text-xs sm:text-sm text-muted-gray leading-relaxed">
              {t.footer.communityDescription}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <TrackedLink
              href="https://discord.gg/wrN9KRvubj"
              external
              source="footer_community"
              label="Discord"
              className="inline-flex items-center gap-2 bg-arcade-magenta hover:bg-arcade-magenta/90 text-pure-white px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider transition-colors rounded-none"
            >
              <DiscordIcon className="h-4 w-4" />
              <span>{t.footer.joinDiscord}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </TrackedLink>
            <TrackedLink
              href="https://github.com/balddogarcade/"
              external
              source="footer_community"
              label="GitHub"
              className="inline-flex items-center gap-2 bg-carbon border border-charcoal hover:border-steel text-silver-gray hover:text-pure-white px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider transition-colors rounded-none"
            >
              <GithubIcon className="h-4 w-4" />
              <span>GitHub</span>
            </TrackedLink>
            <TrackedLink
              href="https://x.com/BaldDogArcade"
              external
              source="footer_community"
              label="X"
              className="inline-flex items-center gap-2 bg-carbon border border-charcoal hover:border-steel text-silver-gray hover:text-pure-white px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider transition-colors rounded-none"
            >
              <XIcon className="h-4 w-4" />
              <span>X / Twitter</span>
            </TrackedLink>
            <TrackedLink
              href="https://www.youtube.com/@BaldDogArcade"
              external
              source="footer_community"
              label="YouTube"
              className="inline-flex items-center gap-2 bg-carbon border border-charcoal hover:border-steel text-silver-gray hover:text-pure-white px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider transition-colors rounded-none"
            >
              <YoutubeIcon className="h-4 w-4" />
              <span>YouTube</span>
            </TrackedLink>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-12">
          
          {/* Brand Info (2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <TrackedLink href={homeHref} source="footer_brand" label={t.common.brandName} className="inline-flex items-center group">
              <Image
                src="/images/logo-neogeo.webp"
                alt={t.common.brandName}
                width={220}
                height={36}
                unoptimized
                className="h-9 w-auto object-contain transition-opacity duration-200 group-hover:opacity-90"
              />
            </TrackedLink>

            <p className="text-xs sm:text-sm text-muted-gray leading-relaxed max-w-sm">
              {t.footer.brandDescription}
            </p>

            <ul className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-2 text-sm sm:text-base font-medium">
              <li>
                <TrackedLink
                  source="footer"
                  href={localizePath("/wiki/rol-supporter", locale)}
                  label={locale === "en" ? "Donate" : "Donar"}
                  className="inline-flex items-center gap-2.5 text-arcade-amber hover:text-amber-300 transition-colors"
                >
                  <span aria-hidden="true" className="text-lg leading-none">
                    👑
                  </span>
                  <span>{locale === "en" ? "Donate" : "Donar"}</span>
                </TrackedLink>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsContactModalOpen(true)}
                  className="inline-flex items-center gap-2.5 text-arcade-cyan hover:text-pure-white transition-colors cursor-pointer"
                >
                  <span aria-hidden="true" className="text-lg leading-none">
                    💌
                  </span>
                  <span>{t.footer.contact}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleReportBugClick}
                  className="inline-flex items-center gap-2.5 text-arcade-magenta hover:text-pure-white transition-colors cursor-pointer"
                >
                  <span aria-hidden="true" className="text-lg leading-none">
                    🐞
                  </span>
                  <span>{t.footer.reportBug}</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Column: Navegación */}
          <div className="space-y-3">
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-pure-white">
              {t.footer.navigationTitle}
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <TrackedLink href={homeHref} source="footer_nav" label={t.footer.navHome} className="hover:text-pure-white transition-colors">
                  {t.footer.navHome}
                </TrackedLink>
              </li>
              <li>
                <TrackedLink source="footer" href={statsHref} className="hover:text-pure-white transition-colors">
                  {t.footer.navStats}
                </TrackedLink>
              </li>
              <li>
                <TrackedLink source="footer" href={topDownloadsHref} className="hover:text-pure-white transition-colors">
                  {t.footer.navRankings}
                </TrackedLink>
              </li>
              <li>
                <TrackedLink source="footer" href={mobileHref} className="hover:text-pure-white transition-colors">
                  {t.footer.navMobileWeb}
                </TrackedLink>
              </li>
              <li>
                <TrackedLink source="footer" href={philosophyHref} className="hover:text-pure-white transition-colors">
                  {t.footer.navPhilosophy}
                </TrackedLink>
              </li>
            </ul>
          </div>

          {/* Column: Legal & Políticas */}
          <div className="space-y-3">
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-pure-white">
              {t.footer.legalTitle}
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <TrackedLink source="footer" href={privacyHref} className="hover:text-pure-white transition-colors">
                  {t.footer.privacyPolicy}
                </TrackedLink>
              </li>
              <li>
                <TrackedLink source="footer" href={termsHref} className="hover:text-pure-white transition-colors">
                  {t.footer.termsOfService}
                </TrackedLink>
              </li>
              <li>
                <TrackedLink source="footer" href={gplHref} className="hover:text-pure-white transition-colors">
                  {t.footer.gplLicense}
                </TrackedLink>
              </li>
            </ul>
          </div>

          {/* Column: Enlaces Oficiales */}
          <div className="space-y-3">
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-pure-white">
              {t.footer.ecosystemTitle}
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="https://github.com/balddogarcade/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-pure-white transition-colors inline-flex items-center gap-1.5"
                >
                  <GithubIcon className="h-3.5 w-3.5" />
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3 w-3 text-muted-gray" />
                </a>
              </li>
              <li>
                <a
                  href="https://discord.gg/wrN9KRvubj"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-pure-white transition-colors inline-flex items-center gap-1.5"
                >
                  <DiscordIcon className="h-3.5 w-3.5" />
                  <span>Discord</span>
                  <ArrowUpRight className="h-3 w-3 text-muted-gray" />
                </a>
              </li>
              <li>
                <a
                  href="https://x.com/BaldDogArcade"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-pure-white transition-colors inline-flex items-center gap-1.5"
                >
                  <XIcon className="h-3.5 w-3.5" />
                  <span>X / Twitter</span>
                  <ArrowUpRight className="h-3 w-3 text-muted-gray" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.youtube.com/@BaldDogArcade"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-pure-white transition-colors inline-flex items-center gap-1.5"
                >
                  <YoutubeIcon className="h-3.5 w-3.5" />
                  <span>YouTube</span>
                  <ArrowUpRight className="h-3 w-3 text-muted-gray" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.instagram.com/balddogarcade/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-pure-white transition-colors inline-flex items-center gap-1.5"
                >
                  <InstagramIcon className="h-3.5 w-3.5" />
                  <span>Instagram</span>
                  <ArrowUpRight className="h-3 w-3 text-muted-gray" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.reddit.com/user/balddogarcade/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-pure-white transition-colors inline-flex items-center gap-1.5"
                >
                  <RedditIcon className="h-3.5 w-3.5" />
                  <span>Reddit</span>
                  <ArrowUpRight className="h-3 w-3 text-muted-gray" />
                </a>
              </li>
              <li>
                <a
                  href="https://alternativeto.net/user/balddogarcade/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-pure-white transition-colors inline-flex items-center gap-1.5"
                >
                  <AlternativeToIcon className="h-3.5 w-3.5" />
                  <span>AlternativeTo</span>
                  <ArrowUpRight className="h-3 w-3 text-muted-gray" />
                </a>
              </li>
              <li>
                <a
                  href="https://balddogarcade.itch.io/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-pure-white transition-colors inline-flex items-center gap-1.5"
                >
                  <ItchIoIcon className="h-3.5 w-3.5" />
                  <span>itch.io</span>
                  <ArrowUpRight className="h-3 w-3 text-muted-gray" />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/balddogarcade/Balddog-Main-Webpage/releases"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-pure-white transition-colors inline-flex items-center gap-1.5"
                >
                  <Package className="h-3.5 w-3.5" />
                  <span>{t.footer.releasesApks}</span>
                  <ArrowUpRight className="h-3 w-3 text-muted-gray" />
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar: Preservation Declaration & Author */}
        <div className="mt-12 pt-8 border-t border-charcoal/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-gray">
          <p className="text-center sm:text-left">
            {t.footer.preservationDeclaration}
          </p>
          <p className="shrink-0 font-mono text-center sm:text-right">
            {t.footer.copyrightBy}{" "}
            <TrackedLink
              href="https://cbaeza.com"
              external
              source="footer_author"
              label="Carlos Baeza Negroni"
              className="text-silver-gray hover:text-pure-white underline underline-offset-4 transition-colors"
            >
              Carlos Baeza Negroni
            </TrackedLink>
          </p>
        </div>

      </div>

      {isContactModalOpen && (
        <ContactModal
          isOpen={isContactModalOpen}
          onClose={() => setIsContactModalOpen(false)}
        />
      )}

      {isBugModalOpen && (
        <BugReportModal
          isOpen={isBugModalOpen}
          onClose={() => setIsBugModalOpen(false)}
        />
      )}
    </footer>
  );
}
