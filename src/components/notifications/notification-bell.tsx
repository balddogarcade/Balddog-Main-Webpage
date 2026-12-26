"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { getExpansionDictionary } from "@/i18n/expansion";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  href?: string | null;
  read_at?: string | null;
  created_at: string;
}

export interface NotificationBellProps {
  items?: NotificationItem[];
  locale?: Locale;
  onMarkRead?: (id: string) => void;
  onMarkAllRead?: () => void;
  className?: string;
}

export function NotificationBell({
  items = [],
  locale = "es",
  onMarkRead,
  onMarkAllRead,
  className,
}: NotificationBellProps) {
  const t = getExpansionDictionary(locale).notifications;
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement | null>(null);

  const unreadCount = items.filter((n) => !n.read_at).length;

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative inline-flex", className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t.openAriaLabel}
        aria-expanded={open}
        className="relative inline-flex items-center justify-center h-9 w-9 bg-carbon border border-charcoal hover:border-steel text-silver-gray hover:text-pure-white rounded-none transition-colors cursor-pointer"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-arcade-magenta text-pure-white font-mono text-[10px] font-bold flex items-center justify-center leading-none">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 top-full w-80 max-w-[90vw] bg-carbon border border-steel shadow-2xl z-[80] rounded-none">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-charcoal bg-pure-black">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-pure-white">
              {t.title}
            </span>
            {unreadCount > 0 && onMarkAllRead && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 font-mono text-[10px] text-arcade-cyan hover:text-pure-white cursor-pointer"
              >
                <CheckCheck className="h-3 w-3" />
                {t.markAllRead}
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-charcoal/70">
            {items.length === 0 ? (
              <p className="p-4 text-xs text-muted-gray text-center">{t.empty}</p>
            ) : (
              items.map((item) => {
                const body = (
                  <div
                    className={cn(
                      "px-3.5 py-3 text-left transition-colors hover:bg-graphite/60",
                      !item.read_at && "border-l-2 border-l-arcade-magenta bg-arcade-magenta/5"
                    )}
                  >
                    <p className="font-display text-xs font-bold text-pure-white">
                      {item.title}
                    </p>
                    {item.body && (
                      <p className="text-[11px] text-silver-gray mt-0.5 leading-snug">
                        {item.body}
                      </p>
                    )}
                  </div>
                );
                return item.href ? (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => {
                      if (!item.read_at) onMarkRead?.(item.id);
                      setOpen(false);
                    }}
                  >
                    {body}
                  </Link>
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (!item.read_at) onMarkRead?.(item.id);
                      setOpen(false);
                    }}
                    className="w-full text-left cursor-pointer"
                  >
                    {body}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
