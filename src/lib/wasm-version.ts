/**
 * Bump this version string whenever public/wasm/fbneo.js or fbneo.wasm.gz
 * is rebuilt so Cloudflare immutable edge/browser caches invalidate cleanly.
 */
export const WASM_VERSION = "0.3.0-fbneo-5f6bdff9-netplay";

export function getWasmJsUrl(): string {
  return `/wasm/fbneo.js?v=${encodeURIComponent(WASM_VERSION)}`;
}

export function getWasmBinaryUrl(): string {
  return `/wasm/fbneo.wasm.gz?v=${encodeURIComponent(WASM_VERSION)}`;
}
