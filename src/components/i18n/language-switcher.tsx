"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown } from "lucide-react";
import { useTranslation } from "@/components/i18n/locale-context";

function LocaleFlag({
  code,
  className = "h-3.5 w-5 inline-block shrink-0 border border-charcoal",
}: {
  code: string;
  className?: string;
}) {
  if (code.toUpperCase() === "ES") {
    return (
      <svg
        viewBox="0 0 3 2"
        className={className}
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <rect width="3" height="2" fill="#AA151B" />
        <rect y="0.5" width="3" height="1" fill="#F1BF00" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 3 2"
      className={className}
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="3" height="2" fill="#B22234" />
      <path
        d="M0,0.28H3M0,0.68H3M0,1.08H3M0,1.48H3M0,1.88H3"
        stroke="#FFFFFF"
        strokeWidth="0.16"
      />
      <rect width="1.25" height="1.08" fill="#3C3B6E" />
    </svg>
  );
}
import { trackLanguageSwitch } from "@/lib/analytics";
import {
  LOCALES,
  LOCALE_META,
  type Locale,
} from "@/i18n/config";
import { switchLocalePath } from "@/i18n/routing";

interface LanguageSwitcherProps {
  variant?: "desktop" | "mobile";
  onSelect?: () => void;
}

export function LanguageSwitcher({
  variant = "desktop",
  onSelect,
}: LanguageSwitcherProps) {
  const { locale, t, persistLocale } = useTranslation();
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleSelectLocale = (targetLocale: Locale) => {
    setOpen(false);
    persistLocale(targetLocale);
    onSelect?.();

    if (targetLocale === locale) return;

    const search = typeof window !== "undefined" ? window.location.search : "";
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const nextUrl = switchLocalePath(pathname, targetLocale, search, hash);
    trackLanguageSwitch(locale, targetLocale, pathname);
    router.push(nextUrl);
  };

  const currentMeta = LOCALE_META[locale];

  if (variant === "mobile") {
    return (
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={t.languageSwitcher.ariaLabel}
          className="w-full flex items-center justify-between px-3 py-2 text-sm font-medium text-silver-gray hover:bg-graphite hover:text-pure-white border border-charcoal bg-obsidian transition-colors rounded-none"
        >
          <span className="inline-flex items-center gap-2.5">
            <LocaleFlag code={currentMeta.flagCode} className="h-3.5 w-5 border border-charcoal" />
            <span>{currentMeta.nativeName}</span>
            <span className="text-[11px] font-mono text-muted-gray">
              ({currentMeta.shortLabel})
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 text-muted-gray transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {open && (
          <div
            role="listbox"
            aria-label={t.languageSwitcher.selectLanguage}
            className="mt-1 border border-charcoal bg-obsidian divide-y divide-charcoal/70"
          >
            {LOCALES.map((code) => {
              const meta = LOCALE_META[code];
              const isSelected = code === locale;
              return (
                <button
                  key={code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelectLocale(code)}
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm transition-colors ${
                    isSelected
                      ? "bg-graphite text-pure-white font-semibold"
                      : "text-silver-gray hover:bg-graphite/60 hover:text-pure-white"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <LocaleFlag code={meta.flagCode} className="h-3.5 w-5 border border-charcoal" />
                    <span>{meta.nativeName}</span>
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 text-arcade-magenta" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={t.languageSwitcher.ariaLabel}
        className="inline-flex items-center gap-2 h-9 py-0 px-3 leading-none border border-charcoal bg-carbon/90 hover:border-steel text-silver-gray hover:text-pure-white text-xs font-display font-bold uppercase tracking-wider transition-colors rounded-none cursor-pointer"
      >
        <LocaleFlag code={currentMeta.flagCode} className="h-3.5 w-5 border border-charcoal" />
        <span>{currentMeta.shortLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-muted-gray transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t.languageSwitcher.selectLanguage}
          className="absolute right-0 mt-1.5 w-40 border border-charcoal bg-obsidian shadow-xl z-50 divide-y divide-charcoal/70"
        >
          {LOCALES.map((code) => {
            const meta = LOCALE_META[code];
            const isSelected = code === locale;
            return (
              <button
                key={code}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelectLocale(code)}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-graphite text-pure-white font-semibold"
                    : "text-silver-gray hover:bg-graphite/60 hover:text-pure-white"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <LocaleFlag code={meta.flagCode} className="h-3.5 w-5 border border-charcoal" />
                  <span>{meta.nativeName}</span>
                </span>
                {isSelected && <Check className="h-3.5 w-3.5 text-arcade-magenta" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
