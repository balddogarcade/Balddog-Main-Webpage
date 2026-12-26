"use client";

import * as React from "react";
import {
  NotificationBell,
  type NotificationItem,
} from "@/components/notifications/notification-bell";
import type { Locale } from "@/i18n/config";
import { recordNonFatal } from "@/lib/diagnostics";
import {
  localizeNotificationHref,
  markNotificationReadById,
} from "@/lib/notifications-utils";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function LiveNotificationBell({
  userId,
  locale,
}: {
  userId: string;
  locale: Locale;
}) {
  const [items, setItems] = React.useState<NotificationItem[]>([]);
  const rawInstanceId = React.useId();
  const instanceId = rawInstanceId.replace(/[^a-zA-Z0-9_-]/g, "");

  React.useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function load() {
      try {
        const { data, error } = await supabase
          .from("notifications")
          .select("id, title, body, href, read_at, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(20);
        if (!error && active && Array.isArray(data)) {
          setItems(data as NotificationItem[]);
        }
      } catch (err) {
        recordNonFatal(err, { area: "notifications", action: "load" });
      }
    }

    void load();

    try {
      channel = supabase
        .channel(`notifications:${userId}:${instanceId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${userId}`,
          },
          (payload) => {
            const row = payload.new as NotificationItem;
            if (row?.id) {
              setItems((prev) => [row, ...prev.slice(0, 19)]);
            }
          }
        )
        .subscribe();
    } catch (err) {
      recordNonFatal(err, { area: "notifications", action: "subscribe" });
    }

    return () => {
      active = false;
      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, [userId, instanceId]);

  const handleMarkRead = React.useCallback(
    async (notificationId: string) => {
      const target = items.find((i) => i.id === notificationId);
      if (!target || target.read_at) return;
      const nowIso = new Date().toISOString();
      setItems((prev) => markNotificationReadById(prev, notificationId, nowIso));
      try {
        const supabase = getSupabaseBrowserClient();
        await supabase
          .from("notifications")
          .update({ read_at: nowIso })
          .eq("id", notificationId)
          .eq("user_id", userId)
          .is("read_at", null);
      } catch (err) {
        recordNonFatal(err, { area: "notifications", action: "mark_read" });
      }
    },
    [items, userId]
  );

  const handleMarkAllRead = React.useCallback(async () => {
    const unreadIds = items.filter((i) => !i.read_at).map((i) => i.id);
    if (unreadIds.length === 0) return;
    const nowIso = new Date().toISOString();
    setItems((prev) =>
      prev.map((item) => (item.read_at ? item : { ...item, read_at: nowIso }))
    );
    try {
      const supabase = getSupabaseBrowserClient();
      await supabase
        .from("notifications")
        .update({ read_at: nowIso })
        .eq("user_id", userId)
        .is("read_at", null);
    } catch (err) {
      recordNonFatal(err, { area: "notifications", action: "mark_all_read" });
    }
  }, [items, userId]);

  const localizedItems = React.useMemo(
    () =>
      items.map((item) => ({
        ...item,
        href: localizeNotificationHref(item.href, locale),
      })),
    [items, locale]
  );

  return (
    <NotificationBell
      items={localizedItems}
      locale={locale}
      onMarkRead={(id) => void handleMarkRead(id)}
      onMarkAllRead={() => void handleMarkAllRead()}
    />
  );
}
