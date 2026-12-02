export const ALLOWED_IPFS_HOSTS = [
  "gateway.pinata.cloud",
  "ipfs.io",
  "dweb.link",
  "w3s.link",
  "cloudflare-ipfs.com",
] as const;

export const IPFS_IMAGE_GATEWAYS = [
  "https://gateway.pinata.cloud/ipfs/",
  "https://ipfs.io/ipfs/",
  "https://dweb.link/ipfs/",
] as const;

export const IMAGE_WIDTH_BUCKETS = [256, 384, 640, 800, 1080, 1440] as const;
export const DEFAULT_IMAGE_WIDTH = 640;
export const DEFAULT_IMAGE_QUALITY = 80;
export const MIN_IMAGE_QUALITY = 40;
export const MAX_IMAGE_QUALITY = 90;

export type ImageTargetFormat = "image/avif" | "image/webp" | null;

export interface ParsedIpfsImageSource {
  ipfsPath: string;
  gatewayUrls: string[];
}

function isAllowedIpfsHost(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return (ALLOWED_IPFS_HOSTS as readonly string[]).includes(normalized);
}

/**
 * Valida una URL de imagen IPFS (o esquema ipfs://) contra una allowlist estricta
 * para prevenir SSRF y extrae el path /ipfs/<cid>[/subpath] junto con los gateways de fallback.
 */
export function parseIpfsImageUrl(rawUrl: string | null | undefined): ParsedIpfsImageSource | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let ipfsPath: string | null = null;
  let preferredOrigin: string | null = null;

  if (trimmed.startsWith("ipfs://")) {
    const rest = trimmed.slice("ipfs://".length).replace(/^ipfs\//, "").replace(/^\/+/, "");
    if (!rest || rest.includes("..")) return null;
    ipfsPath = rest;
  } else {
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return null;
    }

    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.port && parsed.port !== "443") return null;
    if (!isAllowedIpfsHost(parsed.hostname)) return null;

    const match = parsed.pathname.match(/^\/ipfs\/(.+)$/);
    if (!match || !match[1] || match[1].includes("..")) return null;

    ipfsPath = match[1].replace(/^\/+/, "");
    preferredOrigin = `https://${parsed.hostname.toLowerCase()}/ipfs/`;
  }

  if (!ipfsPath || ipfsPath.length > 512) return null;

  const gatewayUrls: string[] = [];
  if (preferredOrigin) {
    gatewayUrls.push(`${preferredOrigin}${ipfsPath}`);
  }
  for (const gw of IPFS_IMAGE_GATEWAYS) {
    const candidate = `${gw}${ipfsPath}`;
    if (!gatewayUrls.includes(candidate)) {
      gatewayUrls.push(candidate);
    }
  }

  return { ipfsPath, gatewayUrls };
}

/**
 * Ajusta el ancho solicitado al bucket discreto inmediatamente superior (o máximo)
 * para maximizar el cache hit ratio en Cloudflare.
 */
export function snapImageWidth(rawWidth: string | number | null | undefined): number {
  const parsed = typeof rawWidth === "number" ? rawWidth : Number.parseInt(String(rawWidth ?? ""), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_IMAGE_WIDTH;
  }
  for (const bucket of IMAGE_WIDTH_BUCKETS) {
    if (parsed <= bucket) return bucket;
  }
  return IMAGE_WIDTH_BUCKETS[IMAGE_WIDTH_BUCKETS.length - 1];
}

export function clampImageQuality(rawQuality: string | number | null | undefined): number {
  const parsed = typeof rawQuality === "number" ? rawQuality : Number.parseInt(String(rawQuality ?? ""), 10);
  if (!Number.isFinite(parsed)) {
    return DEFAULT_IMAGE_QUALITY;
  }
  return Math.min(MAX_IMAGE_QUALITY, Math.max(MIN_IMAGE_QUALITY, Math.round(parsed)));
}

export function resolveTargetFormat(
  formatParam: string | null | undefined,
  acceptHeader: string | null | undefined
): ImageTargetFormat {
  const normalized = (formatParam ?? "auto").trim().toLowerCase();
  if (normalized === "webp") return "image/webp";
  if (normalized === "avif") return "image/avif";
  if (normalized === "orig" || normalized === "original") return null;

  const accept = (acceptHeader ?? "").toLowerCase();
  if (accept.includes("image/avif")) return "image/avif";
  if (accept.includes("image/webp")) return "image/webp";
  return "image/webp";
}

/**
 * Resuelve la lista ordenada de URLs directas HTTPS para una imagen IPFS.
 * Si la URL no pertenece a IPFS (por ejemplo assets locales o Supabase), la devuelve en un arreglo de 1 elemento.
 */
export function resolveDirectIpfsImageUrls(src: string): string[] {
  const parsed = parseIpfsImageUrl(src);
  if (!parsed) return [src];
  return parsed.gatewayUrls;
}

/**
 * Devuelve la URL directa preferida para imágenes IPFS (caché HTTP nativa en cliente).
 * Si la URL no pertenece a IPFS (por ejemplo assets locales o Supabase), la devuelve intacta.
 */
export function buildIpfsImageProxyUrl(
  src: string,
  _width: number = DEFAULT_IMAGE_WIDTH,
  _quality: number = DEFAULT_IMAGE_QUALITY
): string {
  void _width;
  void _quality;
  const parsed = parseIpfsImageUrl(src);
  if (!parsed) return src;
  return parsed.gatewayUrls[0] ?? src;
}

export function buildCanonicalEdgeCacheUrl(
  ipfsPath: string,
  width: number,
  quality: number,
  format: ImageTargetFormat
): string {
  const formatKey = format === "image/avif" ? "avif" : format === "image/webp" ? "webp" : "orig";
  return `https://img-cache.bald.dog/ipfs/${ipfsPath}?w=${width}&q=${quality}&f=${formatKey}`;
}
