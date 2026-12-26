"use client";

import * as React from "react";
import {
  NotificationBell,
  type NotificationItem,
} from "@/components/notifications/notification-bell";
import type { Locale } from "@/i18n/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function LiveNotificationBell({
  userId,
  locale,
}: {
  userId: string;
  locale: Locale;
}) {
  const [items, setItems] = React.useState<NotificationItem[]>([]);

  React.useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();

    async function load() {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, title, body, href, read_at, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(20);
      if (!error && active && Array.isArray(data)) {
        setItems(data as NotificationItem[]);
      }
    }

    void load();

    const channel = supabase
      .channel(`notifications:${userId}`)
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

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  const handleMarkAllRead = React.useCallback(async () => {
    const unreadIds = items.filter((i) => !i.read_at).map((i) => i.id);
    if (unreadIds.length === 0) return;
    const nowIso = new Date().toISOString();
    setItems((prev) =>
      prev.map((item) => (item.read_at ? item : { ...item, read_at: nowIso }))
    );
    const supabase = getSupabaseBrowserClient();
    await supabase
      .from("notifications")
      .update({ read_at: nowIso })
      .eq("user_id", userId)
      .is("read_at", null);
  }, [items, userId]);

  return (
    <NotificationBell
      items={items}
      locale={locale}
      onMarkAllRead={() => void handleMarkAllRead()}
    />
  );
}
