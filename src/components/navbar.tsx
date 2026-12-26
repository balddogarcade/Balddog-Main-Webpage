"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Coins, Crown, LogIn, LogOut, Menu, Trophy, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-context";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { LiveNotificationBell } from "@/components/notifications/live-notification-bell";
import { NavbarPointsBadge } from "@/components/profile/navbar-points-badge";
import { RouletteNavTrigger } from "@/components/games/roulette-nav-trigger";
import { getExpansionDictionary } from "@/i18n/expansion";
import { trackEvent, trackNavigation } from "@/lib/analytics";
import { useTranslation } from "@/components/i18n/locale-context";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { localizePath, stripLocalePrefix } from "@/i18n/routing";

interface NavbarProps {
  transparentOnTop?: boolean;
}

export function Navbar({ transparentOnTop = false }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const [isScrolled, setIsScrolled] = React.useState(false);
  const pathname = usePathname() || "/";
  const cleanPathname = stripLocalePrefix(pathname);
  const { locale, t } = useTranslation();
  const { user, profile, isLoading, openAuthModal, signOut } = useAuth();

  React.useEffect(() => {
    if (!transparentOnTop) return;

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [transparentOnTop]);

  const isTransparent = transparentOnTop && !isScrolled && !mobileMenuOpen;

  const isHomeActive = cleanPathname === "/";
  const isCatalogActive =
    cleanPathname === "/games" || cleanPathname.startsWith("/games/");
  const isRankingsActive =
    cleanPathname === "/rankings" || cleanPathname.startsWith("/rankings/");
  const isGotwActive =
    cleanPathname === "/gotw" || cleanPathname.startsWith("/gotw/");
  const isBountiesActive =
    cleanPathname === "/bounties" || cleanPathname.startsWith("/bounties/");
  const isWikiActive =
    cleanPathname === "/wiki" || cleanPathname.startsWith("/wiki/");
  const isClansActive =
    cleanPathname === "/clans" || cleanPathname.startsWith("/clans/") || cleanPathname.startsWith("/clan/");
  const isProfileActive =
    cleanPathname === "/profile" || cleanPathname.startsWith("/profile/");
  const expT = getExpansionDictionary(locale);

  const getDesktopLinkClass = (active: boolean) =>
    `text-base font-medium transition-colors ${active
      ? "text-arcade-magenta hover:text-pure-white"
      : "text-silver-gray hover:text-pure-white"
    }`;

  const getMobileLinkClass = (active: boolean) =>
    `block rounded-none px-3 py-2 text-sm font-medium hover:bg-graphite hover:text-pure-white ${active ? "text-arcade-magenta" : "text-silver-gray"
    }`;

  const displayUsername =
    profile?.username ?? user?.email?.split("@")[0] ?? t.navbar.defaultUsername;

  const homeHref = localizePath("/", locale);
  const gamesHref = localizePath("/games", locale);
  const rankingsHref = localizePath("/rankings", locale);
  const gotwHref = localizePath("/gotw", locale);
  const bountiesHref = localizePath("/bounties", locale);
  const clansHref = localizePath("/clans", locale);
  const wikiHref = localizePath("/wiki", locale);
  const profileHref = localizePath("/profile", locale);
  const pointsHref = localizePath("/profile?tab=points", locale);
  const supporterHref = localizePath("/profile?tab=supporter", locale);

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-colors duration-300 ${
        isTransparent
          ? "bg-transparent"
          : "bg-obsidian/85 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-screen-2xl items-center justify-between px-4 sm:px-5 lg:px-6">
        {/* Brand Logo */}
        <Link
          href={homeHref}
          onClick={() => trackNavigation(homeHref, "navbar_logo", t.common.brandName)}
          className="flex items-center group"
        >
          <Image
            src="/images/logo-neogeo.webp"
            alt={t.common.brandName}
            width={196}
            height={32}
            unoptimized
            className="h-7 sm:h-8 w-auto object-contain transition-opacity duration-200 group-hover:opacity-90"
            priority
          />
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-7">
          <Link
            href={homeHref}
            onClick={() => trackNavigation(homeHref, "navbar_desktop", t.navbar.home)}
            className={getDesktopLinkClass(isHomeActive)}
          >
            {t.navbar.home}
          </Link>
          <Link
            href={gamesHref}
            onClick={() => trackNavigation(gamesHref, "navbar_desktop", t.navbar.catalog)}
            className={getDesktopLinkClass(isCatalogActive)}
          >
            {t.navbar.catalog}
          </Link>
          <Link
            href={rankingsHref}
            onClick={() => trackNavigation(rankingsHref, "navbar_desktop", t.navbar.rankings)}
            className={getDesktopLinkClass(isRankingsActive)}
          >
            {t.navbar.rankings}
          </Link>
          <Link
            href={gotwHref}
            onClick={() => trackNavigation(gotwHref, "navbar_desktop", expT.gotw.tabLabel)}
            className={getDesktopLinkClass(isGotwActive)}
          >
            {expT.gotw.tabLabel}
          </Link>
          <Link
            href={bountiesHref}
            onClick={() => trackNavigation(bountiesHref, "navbar_desktop", expT.bounties.tabLabel)}
            className={getDesktopLinkClass(isBountiesActive)}
          >
            {expT.bounties.tabLabel}
          </Link>
          <Link
            href={clansHref}
            onClick={() => trackNavigation(clansHref, "navbar_desktop", expT.clans.navLabel)}
            className={getDesktopLinkClass(isClansActive)}
          >
            {expT.clans.navLabel}
          </Link>
          <Link
            href={wikiHref}
            onClick={() => trackNavigation(wikiHref, "navbar_desktop", t.navbar.wiki)}
            className={getDesktopLinkClass(isWikiActive)}
          >
            {t.navbar.wiki}
          </Link>
        </nav>

        {/* Auth Action / User Menu (Desktop) */}
        <div className="hidden sm:flex items-center gap-2 relative">
          <LanguageSwitcher variant="desktop" />
          {!isLoading && user && (
            <NavbarPointsBadge userId={user.id} locale={locale} />
          )}
          <RouletteNavTrigger locale={locale} />
          {!isLoading && user ? (
            <div className="flex items-center gap-2">
              <LiveNotificationBell userId={user.id} locale={locale} />
              <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 h-9 bg-carbon border border-charcoal hover:border-steel px-3 text-xs font-mono text-pure-white transition-colors rounded-none cursor-pointer"
              >
                <DiceBearAvatar
                  seed={profile?.avatar_seed || displayUsername}
                  size={22}
                  className="border border-charcoal"
                />
                <span className="max-w-[140px] truncate">
                  @<UsernameWithBadge
                    username={displayUsername}
                    isSupporter={(profile as { is_supporter?: boolean } | null)?.is_supporter}
                    interactiveCrown={false}
                  />
                </span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-carbon border border-charcoal shadow-xl z-50 py-1">
                  <Link
                    href={profileHref}
                    onClick={() => {
                      setUserMenuOpen(false);
                      trackNavigation(profileHref, "navbar_user_menu", t.navbar.myProfile);
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-xs font-mono text-silver-gray hover:bg-graphite hover:text-pure-white"
                  >
                    <User className="h-3.5 w-3.5" />
                    {t.navbar.myProfile}
                  </Link>
                  <Link
                    href={pointsHref}
                    onClick={() => {
                      setUserMenuOpen(false);
                      trackNavigation(pointsHref, "navbar_user_menu", "Arcade Points");
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-xs font-mono text-arcade-amber hover:bg-graphite hover:text-pure-white"
                  >
                    <Coins className="h-3.5 w-3.5" />
                    Arcade Points (AP)
                  </Link>
                  <Link
                    href={supporterHref}
                    onClick={() => {
                      setUserMenuOpen(false);
                      trackNavigation(
                        supporterHref,
                        "navbar_user_menu",
                        t.navbar.becomeSupporter
                      );
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-xs font-mono text-arcade-amber hover:bg-graphite hover:text-amber-300"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    {t.navbar.becomeSupporter}
                  </Link>
                  <Link
                    href={rankingsHref}
                    onClick={() => {
                      setUserMenuOpen(false);
                      trackNavigation(rankingsHref, "navbar_user_menu", t.navbar.rankings1cc);
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-xs font-mono text-silver-gray hover:bg-graphite hover:text-pure-white"
                  >
                    <Trophy className="h-3.5 w-3.5" />
                    {t.navbar.rankings1cc}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      void signOut();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-mono text-arcade-magenta hover:bg-graphite text-left border-t border-charcoal"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    {t.navbar.logout}
                  </button>
                </div>
              )}
            </div>
            </div>
          ) : (
            <Button
              variant="default"
              size="sm"
              className="h-9 py-0 px-3 gap-2 leading-none"
              onClick={() => openAuthModal("login", "navbar_desktop")}
            >
              <LogIn className="h-3.5 w-3.5 shrink-0" />
              <span>{t.navbar.login}</span>
            </Button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <div className="flex md:hidden items-center gap-1.5">
          {!isLoading && user && (
            <NavbarPointsBadge userId={user.id} locale={locale} compact />
          )}
          <RouletteNavTrigger locale={locale} />
          {!isLoading && user ? (
            <>
              <LiveNotificationBell userId={user.id} locale={locale} />
              <Link
                href={profileHref}
                onClick={() => trackNavigation(profileHref, "navbar_mobile_avatar", t.navbar.myProfile)}
                className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal px-2 py-1 text-xs font-mono text-pure-white"
              >
                <DiceBearAvatar
                  seed={profile?.avatar_seed || displayUsername}
                  size={20}
                />
              </Link>
            </>
          ) : (
            <Button
              variant="default"
              size="sm"
              className="h-9 px-3 text-xs gap-1.5"
              onClick={() => openAuthModal("login", "navbar_mobile")}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden xs:inline">{t.navbar.loginShort}</span>
            </Button>
          )}
          <button
            onClick={() => {
              const nextState = !mobileMenuOpen;
              setMobileMenuOpen(nextState);
              trackEvent("mobile_menu_toggle", { open: nextState });
            }}
            className="rounded-none border border-charcoal bg-carbon p-2 text-silver-gray hover:text-pure-white hover:bg-graphite transition-colors"
            aria-label={mobileMenuOpen ? t.navbar.closeMenu : t.navbar.openMenu}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-charcoal bg-carbon px-4 pt-3 pb-6 space-y-3">
          <Link
            href={homeHref}
            onClick={() => {
              setMobileMenuOpen(false);
              trackNavigation(homeHref, "navbar_mobile", t.navbar.home);
            }}
            className={getMobileLinkClass(isHomeActive)}
          >
            {t.navbar.home}
          </Link>
          <Link
            href={gamesHref}
            onClick={() => {
              setMobileMenuOpen(false);
              trackNavigation(gamesHref, "navbar_mobile", t.navbar.catalog);
            }}
            className={getMobileLinkClass(isCatalogActive)}
          >
            {t.navbar.catalog}
          </Link>
          <Link
            href={rankingsHref}
            onClick={() => {
              setMobileMenuOpen(false);
              trackNavigation(rankingsHref, "navbar_mobile", t.navbar.rankings);
            }}
            className={getMobileLinkClass(isRankingsActive)}
          >
            {t.navbar.rankings}
          </Link>
          <Link
            href={gotwHref}
            onClick={() => {
              setMobileMenuOpen(false);
              trackNavigation(gotwHref, "navbar_mobile", expT.gotw.tabLabel);
            }}
            className={getMobileLinkClass(isGotwActive)}
          >
            {expT.gotw.tabLabel}
          </Link>
          <Link
            href={bountiesHref}
            onClick={() => {
              setMobileMenuOpen(false);
              trackNavigation(bountiesHref, "navbar_mobile", expT.bounties.tabLabel);
            }}
            className={getMobileLinkClass(isBountiesActive)}
          >
            {expT.bounties.tabLabel}
          </Link>
          <Link
            href={clansHref}
            onClick={() => {
              setMobileMenuOpen(false);
              trackNavigation(clansHref, "navbar_mobile", expT.clans.navLabel);
            }}
            className={getMobileLinkClass(isClansActive)}
          >
            {expT.clans.navLabel}
          </Link>
          <Link
            href={wikiHref}
            onClick={() => {
              setMobileMenuOpen(false);
              trackNavigation(wikiHref, "navbar_mobile", t.navbar.wiki);
            }}
            className={getMobileLinkClass(isWikiActive)}
          >
            {t.navbar.wiki}
          </Link>
          {user && (
            <>
              <Link
                href={profileHref}
                onClick={() => {
                  setMobileMenuOpen(false);
                  trackNavigation(profileHref, "navbar_mobile", t.navbar.myProfile);
                }}
                className={getMobileLinkClass(isProfileActive)}
              >
                {t.navbar.myProfile} (@{displayUsername})
              </Link>
              <Link
                href={supporterHref}
                onClick={() => {
                  setMobileMenuOpen(false);
                  trackNavigation(
                    supporterHref,
                    "navbar_mobile",
                    t.navbar.becomeSupporter
                  );
                }}
                className="flex items-center gap-2 rounded-none px-3 py-2 text-sm font-medium text-arcade-amber hover:bg-graphite"
              >
                <Crown className="h-4 w-4" />
                <span>{t.navbar.becomeSupporter}</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void signOut();
                }}
                className="block w-full text-left rounded-none px-3 py-2 text-sm font-medium text-arcade-magenta hover:bg-graphite"
              >
                {t.navbar.logout}
              </button>
            </>
          )}
          <div className="pt-2 border-t border-charcoal/70">
            <LanguageSwitcher
              variant="mobile"
              onSelect={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}
    </header>
  );
}
