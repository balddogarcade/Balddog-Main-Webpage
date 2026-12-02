"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Crown, LogIn, LogOut, Menu, Trophy, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-context";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { trackEvent, trackNavigation } from "@/lib/analytics";

interface NavbarProps {
  transparentOnTop?: boolean;
}

export function Navbar({ transparentOnTop = false }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const [isScrolled, setIsScrolled] = React.useState(false);
  const pathname = usePathname();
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

  const isHomeActive = pathname === "/";
  const isCatalogActive = pathname === "/games" || pathname.startsWith("/games/");
  const isRankingsActive = pathname === "/rankings" || pathname.startsWith("/rankings/");
  const isRoomsActive =
    pathname === "/rooms" ||
    pathname.startsWith("/rooms/") ||
    pathname.startsWith("/room/");
  const isWikiActive = pathname === "/wiki" || pathname.startsWith("/wiki/");

  const getDesktopLinkClass = (active: boolean) =>
    `text-base font-medium transition-colors ${active
      ? "text-arcade-magenta hover:text-pure-white"
      : "text-silver-gray hover:text-pure-white"
    }`;

  const getMobileLinkClass = (active: boolean) =>
    `block rounded-none px-3 py-2 text-sm font-medium hover:bg-graphite hover:text-pure-white ${active ? "text-arcade-magenta" : "text-silver-gray"
    }`;

  const displayUsername = profile?.username ?? user?.email?.split("@")[0] ?? "jugador";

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
          href="/"
          onClick={() => trackNavigation("/", "navbar_logo", "bald.dog ARCADE")}
          className="flex items-center group"
        >
          <Image
            src="/images/logo-neogeo.webp"
            alt="bald.dog ARCADE"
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
            href="/"
            onClick={() => trackNavigation("/", "navbar_desktop", "Inicio")}
            className={getDesktopLinkClass(isHomeActive)}
          >
            Inicio
          </Link>
          <Link
            href="/games"
            onClick={() => trackNavigation("/games", "navbar_desktop", "Catálogo")}
            className={getDesktopLinkClass(isCatalogActive)}
          >
            Catálogo
          </Link>
          <Link
            href="/rankings"
            onClick={() => trackNavigation("/rankings", "navbar_desktop", "Rankings")}
            className={getDesktopLinkClass(isRankingsActive)}
          >
            Rankings
          </Link>
          <Link
            href="/rooms"
            onClick={() => trackNavigation("/rooms", "navbar_desktop", "Salas en Vivo")}
            className={getDesktopLinkClass(isRoomsActive)}
          >
            Salas
          </Link>
          <Link
            href="/wiki"
            onClick={() => trackNavigation("/wiki", "navbar_desktop", "Wiki")}
            className={getDesktopLinkClass(isWikiActive)}
          >
            Wiki
          </Link>
        </nav>

        {/* Auth Action / User Menu (Desktop) */}
        <div className="hidden sm:flex items-center gap-3 relative">
          {!isLoading && user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-mono text-pure-white transition-colors rounded-none"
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
                    href="/profile"
                    onClick={() => {
                      setUserMenuOpen(false);
                      trackNavigation("/profile", "navbar_user_menu", "Mi Perfil");
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-xs font-mono text-silver-gray hover:bg-graphite hover:text-pure-white"
                  >
                    <User className="h-3.5 w-3.5" />
                    Mi Perfil
                  </Link>
                  <Link
                    href="/profile?tab=supporter"
                    onClick={() => {
                      setUserMenuOpen(false);
                      trackNavigation(
                        "/profile?tab=supporter",
                        "navbar_user_menu",
                        "Suscripción Supporter"
                      );
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-xs font-mono text-arcade-amber hover:bg-graphite hover:text-amber-300"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    Suscripción Supporter
                  </Link>
                  <Link
                    href="/rankings"
                    onClick={() => {
                      setUserMenuOpen(false);
                      trackNavigation("/rankings", "navbar_user_menu", "Rankings");
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-xs font-mono text-silver-gray hover:bg-graphite hover:text-pure-white"
                  >
                    <Trophy className="h-3.5 w-3.5" />
                    Rankings 1CC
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
                    Cerrar Sesión
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Button
              variant="default"
              size="sm"
              className="gap-2"
              onClick={() => openAuthModal("login", "navbar_desktop")}
            >
              <LogIn className="h-4 w-4" />
              <span>Iniciar Sesión</span>
            </Button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <div className="flex md:hidden items-center gap-2">
          {!isLoading && user ? (
            <Link
              href="/profile"
              onClick={() => trackNavigation("/profile", "navbar_mobile_avatar", "Perfil")}
              className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal px-2 py-1 text-xs font-mono text-pure-white"
            >
              <DiceBearAvatar
                seed={profile?.avatar_seed || displayUsername}
                size={20}
              />
            </Link>
          ) : (
            <Button
              variant="default"
              size="sm"
              className="h-9 px-3 text-xs gap-1.5"
              onClick={() => openAuthModal("login", "navbar_mobile")}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden xs:inline">Entrar</span>
            </Button>
          )}
          <button
            onClick={() => {
              const nextState = !mobileMenuOpen;
              setMobileMenuOpen(nextState);
              trackEvent("mobile_menu_toggle", { open: nextState });
            }}
            className="rounded-none border border-charcoal bg-carbon p-2 text-silver-gray hover:text-pure-white hover:bg-graphite transition-colors"
            aria-label="Abrir menú"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-charcoal bg-carbon px-4 pt-3 pb-6 space-y-3">
          <Link
            href="/"
            onClick={() => {
              setMobileMenuOpen(false);
              trackNavigation("/", "navbar_mobile", "Inicio");
            }}
            className={getMobileLinkClass(isHomeActive)}
          >
            Inicio
          </Link>
          <Link
            href="/games"
            onClick={() => {
              setMobileMenuOpen(false);
              trackNavigation("/games", "navbar_mobile", "Catálogo");
            }}
            className={getMobileLinkClass(isCatalogActive)}
          >
            Catálogo
          </Link>
          <Link
            href="/rankings"
            onClick={() => {
              setMobileMenuOpen(false);
              trackNavigation("/rankings", "navbar_mobile", "Rankings");
            }}
            className={getMobileLinkClass(isRankingsActive)}
          >
            Rankings
          </Link>
          <Link
            href="/rooms"
            onClick={() => {
              setMobileMenuOpen(false);
              trackNavigation("/rooms", "navbar_mobile", "Salas en Vivo");
            }}
            className={getMobileLinkClass(isRoomsActive)}
          >
            Salas
          </Link>
          <Link
            href="/wiki"
            onClick={() => {
              setMobileMenuOpen(false);
              trackNavigation("/wiki", "navbar_mobile", "Wiki");
            }}
            className={getMobileLinkClass(isWikiActive)}
          >
            Wiki
          </Link>
          {user && (
            <>
              <Link
                href="/profile"
                onClick={() => {
                  setMobileMenuOpen(false);
                  trackNavigation("/profile", "navbar_mobile", "Mi Perfil");
                }}
                className={getMobileLinkClass(pathname === "/profile")}
              >
                Mi Perfil (@{displayUsername})
              </Link>
              <Link
                href="/profile?tab=supporter"
                onClick={() => {
                  setMobileMenuOpen(false);
                  trackNavigation(
                    "/profile?tab=supporter",
                    "navbar_mobile",
                    "Suscripción Supporter"
                  );
                }}
                className="flex items-center gap-2 rounded-none px-3 py-2 text-sm font-medium text-arcade-amber hover:bg-graphite"
              >
                <Crown className="h-4 w-4" />
                <span>Suscripción Supporter</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void signOut();
                }}
                className="block w-full text-left rounded-none px-3 py-2 text-sm font-medium text-arcade-magenta hover:bg-graphite"
              >
                Cerrar Sesión
              </button>
            </>
          )}
        </div>
      )}
    </header>
  );
}
