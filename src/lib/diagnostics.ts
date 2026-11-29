import { trackEvent } from "./analytics";
import {
  addBreadcrumb,
  clearBreadcrumbs,
  formatNonFatalMessage,
  getBreadcrumbs,
  sanitizeDiagnosticMessage,
  type DiagnosticBreadcrumb,
} from "./diagnostics-utils";

export {
  addBreadcrumb,
  clearBreadcrumbs,
  getBreadcrumbs,
  type DiagnosticBreadcrumb,
};

let handlersInstalled = false;

/**
 * Records a non-fatal error to Firebase Analytics (`web_nonfatal_error`) without PII.
 */
export function recordNonFatal(
  error: unknown,
  context: { area: string; action?: string }
): void {
  const sanitizedMsg = formatNonFatalMessage(error);
  addBreadcrumb(`error:${context.area}`, sanitizedMsg);

  if (typeof window === "undefined") return;

  const list = getBreadcrumbs();
  trackEvent("web_nonfatal_error", {
    area: sanitizeDiagnosticMessage(context.area, 40),
    action: context.action ? sanitizeDiagnosticMessage(context.action, 40) : undefined,
    message: sanitizedMsg,
    last_breadcrumb: list.length >= 2 ? list[list.length - 2]?.message : undefined,
  });
}

/**
 * Installs global window error and unhandledrejection listeners once on the client.
 */
export function installGlobalErrorHandlers(): void {
  if (typeof window === "undefined" || handlersInstalled) return;
  handlersInstalled = true;

  window.addEventListener("error", (event) => {
    recordNonFatal(event.error ?? event.message, {
      area: "window_error",
      action: event.filename ? sanitizeDiagnosticMessage(event.filename, 40) : undefined,
    });
  });

  window.addEventListener("unhandledrejection", (event) => {
    recordNonFatal(event.reason, {
      area: "unhandled_rejection",
    });
  });
}
