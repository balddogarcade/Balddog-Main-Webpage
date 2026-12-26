import { trackEvent } from "./analytics";
import {
  buildPerfMarkName,
  computeDurationMs,
  sanitizePerfAttributes,
} from "./performance-utils";

export interface PerformanceTraceHandle {
  name: string;
  putAttribute: (key: string, value: string) => void;
  stop: () => number;
}

/**
 * Starts a lightweight trace using the standard Web Performance API
 * (`performance.now`, `performance.mark`, `performance.measure`) and
 * reports timing telemetry to GA4 (`web_perf_timing`).
 */
export function startTrace(
  traceName: string,
  attributes?: Record<string, string | undefined>
): PerformanceTraceHandle | null {
  if (typeof window === "undefined" || typeof performance === "undefined") {
    return null;
  }

  const startedAt = performance.now();
  const markStart = buildPerfMarkName(traceName, "start", startedAt);
  const attrs = sanitizePerfAttributes(attributes);
  let stopped = false;

  try {
    performance.mark?.(markStart);
  } catch {
    // ignore mark errors in restricted contexts
  }

  return {
    name: traceName,
    putAttribute(key: string, value: string) {
      const cleaned = sanitizePerfAttributes({ [key]: value });
      Object.assign(attrs, cleaned);
    },
    stop(): number {
      if (stopped) return 0;
      stopped = true;
      const endedAt = performance.now();
      const durationMs = computeDurationMs(startedAt, endedAt);

      try {
        const markEnd = buildPerfMarkName(traceName, "end", endedAt);
        performance.mark?.(markEnd);
        performance.measure?.(`bd:${traceName}`, markStart, markEnd);
      } catch {
        // ignore measure errors
      }

      trackEvent("web_perf_timing", {
        trace_name: traceName,
        duration_ms: durationMs,
        ...attrs,
      });

      return durationMs;
    },
  };
}

/**
 * Measures an asynchronous operation using the standard Web Performance API
 * and reports the elapsed time and outcome status to GA4.
 */
export async function measureAsync<T>(
  traceName: string,
  fn: () => Promise<T>,
  attributes?: Record<string, string | undefined>
): Promise<T> {
  const trace = startTrace(traceName, attributes);
  try {
    const result = await fn();
    if (trace) {
      trace.putAttribute("status", "ok");
      trace.stop();
    }
    return result;
  } catch (err) {
    if (trace) {
      trace.putAttribute("status", "error");
      trace.stop();
    }
    throw err;
  }
}
