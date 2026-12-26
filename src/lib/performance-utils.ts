/**
 * Sanitizes custom performance trace attribute keys and values for GA4.
 * Kept pure and dependency-free for Node.js native test runner compatibility.
 */
export function sanitizePerfAttributes(
  attrs?: Record<string, string | undefined>
): Record<string, string> {
  if (!attrs) return {};
  const cleaned: Record<string, string> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (!value) continue;
    const safeKey = key.replace(/[^a-zA-Z0-9_]/g, "_").slice(0, 40);
    if (!safeKey) continue;
    cleaned[safeKey] = value.replace(/\s+/g, " ").trim().slice(0, 100);
  }
  return cleaned;
}

export function buildPerfMarkName(
  traceName: string,
  phase: "start" | "end",
  timestampMs: number
): string {
  return `bd:${traceName}:${phase}:${Math.round(timestampMs)}`;
}

export function computeDurationMs(startedAt: number, endedAt: number): number {
  return Math.max(0, Math.round(endedAt - startedAt));
}
