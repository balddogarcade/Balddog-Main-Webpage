"use client";

import * as React from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  subscribeArcadePresence,
  type LivePresencePayload,
} from "@/lib/presence";

export function useArcadePresence() {
  const [livePlayers, setLivePlayers] = React.useState<LivePresencePayload[]>([]);
  const [isConnected, setIsConnected] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    const unsubscribe = subscribeArcadePresence(
      supabase,
      (players) => {
        if (active) setLivePlayers(players);
      },
      (connected) => {
        if (active) setIsConnected(connected);
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return {
    livePlayers,
    liveCount: livePlayers.length,
    isConnected,
  };
}
