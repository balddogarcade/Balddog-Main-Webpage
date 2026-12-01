import { NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import {
  buildCanonicalEdgeCacheUrl,
  clampImageQuality,
  parseIpfsImageUrl,
  resolveTargetFormat,
  snapImageWidth,
  type ImageTargetFormat,
} from "@/lib/image-proxy-utils";

const GATEWAY_TIMEOUT_MS = 6_000;
const MAX_UPSTREAM_BYTES = 10 * 1024 * 1024;
const TRANSFORMABLE_CONTENT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

function getEdgeCache(): Cache | null {
  if (typeof caches === "undefined") return null;
  const storage = caches as unknown as { default?: Cache };
  return storage.default ?? null;
}

function normalizeMimeType(contentTypeHeader: string | null): string | null {
  if (!contentTypeHeader) return null;
  const mime = contentTypeHeader.split(";")[0]?.trim().toLowerCase();
  return mime && mime.startsWith("image/") ? mime : null;
}

async function fetchFromIpfsGateways(gatewayUrls: string[]): Promise<{
  body: ReadableStream<Uint8Array>;
  contentType: string;
} | null> {
  for (const gatewayUrl of gatewayUrls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), GATEWAY_TIMEOUT_MS);

    try {
      const upstream = await fetch(gatewayUrl, {
        signal: controller.signal,
        headers: {
          Accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8",
        },
      });

      if (!upstream.ok || !upstream.body) {
        continue;
      }

      const contentType = normalizeMimeType(upstream.headers.get("content-type"));
      if (!contentType) {
        continue;
      }

      const contentLengthHeader = upstream.headers.get("content-length");
      if (contentLengthHeader) {
        const len = Number.parseInt(contentLengthHeader, 10);
        if (Number.isFinite(len) && len > MAX_UPSTREAM_BYTES) {
          continue;
        }
      }

      return { body: upstream.body, contentType };
    } catch {
      // Continuar con el siguiente gateway IPFS
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const rawUrl = searchParams.get("url");
  const parsedSource = parseIpfsImageUrl(rawUrl);

  if (!parsedSource) {
    return NextResponse.json(
      { error: "Invalid or disallowed IPFS image URL" },
      { status: 400 }
    );
  }

  const width = snapImageWidth(searchParams.get("w"));
  const quality = clampImageQuality(searchParams.get("q"));
  const formatParam = searchParams.get("f");
  const targetFormat: ImageTargetFormat = resolveTargetFormat(
    formatParam,
    request.headers.get("accept")
  );

  const edgeCache = getEdgeCache();
  const cacheKeyUrl = buildCanonicalEdgeCacheUrl(
    parsedSource.ipfsPath,
    width,
    quality,
    targetFormat
  );
  const cacheKey = new Request(cacheKeyUrl, { method: "GET" });

  if (edgeCache) {
    const cached = await edgeCache.match(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const upstream = await fetchFromIpfsGateways(parsedSource.gatewayUrls);
  if (!upstream) {
    return NextResponse.json(
      { error: "Failed to fetch image from IPFS gateways" },
      { status: 502 }
    );
  }

  let cfEnv: CloudflareEnv | undefined;
  let cfCtx: { waitUntil?: (promise: Promise<unknown>) => void } | undefined;
  try {
    const context = await getCloudflareContext({ async: true });
    cfEnv = context.env;
    cfCtx = context.ctx;
  } catch {
    // Entorno sin contexto Cloudflare (ej. next dev / Node)
  }

  let responseBody: BodyInit = upstream.body;
  let outputContentType = upstream.contentType;

  if (
    cfEnv?.IMAGES &&
    targetFormat &&
    TRANSFORMABLE_CONTENT_TYPES.has(upstream.contentType)
  ) {
    try {
      const transformed = await cfEnv.IMAGES.input(upstream.body)
        .transform({ width, fit: "scale-down" })
        .output({ format: targetFormat, quality });
      responseBody = transformed.image();
      outputContentType = transformed.contentType() || targetFormat;
    } catch {
      // Si falla la transformación de Cloudflare Images, continuar con el stream original si aún es válido
    }
  }

  const headers = new Headers({
    "Content-Type": outputContentType,
    "Cache-Control": "public, max-age=31536000, immutable",
    "CDN-Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  });

  if (!formatParam || formatParam.toLowerCase() === "auto") {
    headers.set("Vary", "Accept");
  }

  const response = new Response(responseBody, { status: 200, headers });

  if (edgeCache) {
    const putPromise = edgeCache.put(cacheKey, response.clone()).catch(() => {});
    if (cfCtx?.waitUntil) {
      cfCtx.waitUntil(putPromise);
    } else {
      await putPromise;
    }
  }

  return response;
}
