import {
  getPerformance,
  trace as createPerfTrace,
  type FirebasePerformance,
  type PerformanceTrace,
} from "firebase/performance";
import { getFirebaseApp } from "./firebase";
import { sanitizeTraceAttributes } from "./analytics-utils";

let perfInstance: FirebasePerformance | null = null;

/**
 * Lazily resolves Firebase Performance Monitoring on supported browser environments.
 */
export function getFirebasePerformance(): FirebasePerformance | null {
  if (typeof window === "undefined") {
    return null;
  }

  if (perfInstance) {
    return perfInstance;
  }

  try {
    const app = getFirebaseApp();
    if (!app) return null;
    perfInstance = getPerformance(app);
    return perfInstance;
  } catch {
    return null;
  }
}

/**
 * Starts a custom Firebase Performance trace safely (no-op if unsupported/SSR).
 */
export function startTrace(
  traceName: string,
  attributes?: Record<string, string | undefined>
): PerformanceTrace | null {
  const perf = getFirebasePerformance();
  if (!perf) return null;

  try {
    const t = createPerfTrace(perf, traceName);
    const cleaned = sanitizeTraceAttributes(attributes);
    for (const [k, v] of Object.entries(cleaned)) {
      t.putAttribute(k, v);
    }
    t.start();
    return t;
  } catch {
    return null;
  }
}

/**
 * Measures an asynchronous operation using Firebase Performance Monitoring.
 */
export async function measureAsync<T>(
  traceName: string,
  fn: () => Promise<T>,
  attributes?: Record<string, string | undefined>
): Promise<T> {
  const t = startTrace(traceName, attributes);
  try {
    const result = await fn();
    if (t) {
      try {
        t.putAttribute("status", "ok");
        t.stop();
      } catch {
        // ignore stop errors
      }
    }
    return result;
  } catch (err) {
    if (t) {
      try {
        t.putAttribute("status", "error");
        t.stop();
      } catch {
        // ignore stop errors
      }
    }
    throw err;
  }
}
