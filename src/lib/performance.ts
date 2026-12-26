import { trackEvent } from "./analytics";
import { sanitizeTraceAttributes } from "./analytics-utils";

export interface PerformanceTraceHandle {
  name: string;
  putAttribute: (key: string, value: string) => void;
  stop: () => number;
}

/**
 * Starts a lightweight trace using the standard Web Performance API
 * (`performance.now`, `performance.mark`, `performance.measure`) and
 * optionally reports timing telemetry to GA4 (`web_perf_timing`).
 */
export function startTrace(
  traceName: string,
  attributes?: Record<string, string | undefined>
): PerformanceTraceHandle | null {
  if (typeof window === "undefined" || typeof performance === "undefined") {
    return null;
  }

  const startedAt = performance.now();
  const markStart = `bd:${traceName}:start:${Math.round(startedAt)}`;
  const attrs = sanitizeTraceAttributes(attributes);
  let stopped = false;

  try {
    performance.mark?.(markStart);
  } catch {
    // ignore mark errors in restricted contexts
  }

  return {
    name: traceName,
    putAttribute(key: string, value: string) {
      const cleaned = sanitizeTraceAttributes({ [key]: value });
      Object.assign(attrs, cleaned);
    },
    stop(): number {
      if (stopped) return 0;
      stopped = true;
      const durationMs = Math.max(0, Math.round(performance.now() - startedAt));

      try {
        const markEnd = `bd:${traceName}:end:${Math.round(performance.now())}`;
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
