"use client";

import * as React from "react";
import { Activity, ShieldCheck, Wifi } from "lucide-react";
import type { NetplayMetrics } from "@/lib/netplay/types";

interface NetplayHudProps {
  metrics: NetplayMetrics;
  localSlot: number;
  resyncing?: boolean;
  pausedReason?: string | null;
}

export function NetplayHud({
  metrics,
  localSlot,
  resyncing = false,
  pausedReason = null,
}: NetplayHudProps) {
  const pingColor =
    metrics.rttMs <= 60
      ? "text-emerald-400"
      : metrics.rttMs <= 120
        ? "text-amber-300"
        : "text-red-400";

  return (
    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] bg-pure-black/80 border border-charcoal px-2.5 py-1 text-silver-gray">
      <span className="font-bold text-pure-white">P{localSlot + 1}</span>
      <span className="uppercase text-arcade-magenta">{metrics.mode}</span>
      <span className="inline-flex items-center gap-1">
        <Wifi className={`h-3 w-3 ${pingColor}`} />
        <span className={pingColor}>{metrics.rttMs} ms</span>
      </span>
      <span
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 border ${
          metrics.connectionType === "p2p"
            ? "border-emerald-500/40 text-emerald-300"
            : metrics.connectionType === "relay"
              ? "border-amber-500/40 text-amber-300"
              : "border-charcoal text-muted-gray"
        }`}
      >
        <ShieldCheck className="h-3 w-3" />
        {metrics.connectionType === "p2p"
          ? "P2P"
          : metrics.connectionType === "relay"
            ? "TURN"
            : "..."}
      </span>
      <span className="inline-flex items-center gap-1 text-muted-gray">
        <Activity className="h-3 w-3" />
        D{metrics.inputDelay}
        {metrics.mode === "rollback" ? ` · RB${metrics.rollbacks}` : ""}
      </span>
      {resyncing ? (
        <span className="text-amber-300 font-bold">RESYNC...</span>
      ) : null}
      {pausedReason ? (
        <span className="text-amber-300 font-bold">{pausedReason}</span>
      ) : null}
    </div>
  );
}
