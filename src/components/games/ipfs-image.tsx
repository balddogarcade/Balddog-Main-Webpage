"use client";

import * as React from "react";
import { buildIpfsImageProxyUrl } from "@/lib/image-proxy-utils";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";

type ImageStatus = "loading" | "loaded" | "error";

interface IpfsImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  containerClassName?: string;
  loading?: "eager" | "lazy";
  fallbackText?: string;
  widthHint?: number;
}

export function IpfsImage({
  src,
  alt,
  className = "h-full w-full object-cover",
  containerClassName = "relative h-full w-full overflow-hidden bg-obsidian",
  loading = "eager",
  fallbackText = "SIN PORTADA",
  widthHint = 640,
}: IpfsImageProps) {
  const imgRef = React.useRef<HTMLImageElement | null>(null);
  const [loadedSrc, setLoadedSrc] = React.useState<string | null>(null);
  const [errorSrc, setErrorSrc] = React.useState<string | null>(null);
  const [fallbackFromSrc, setFallbackFromSrc] = React.useState<string | null>(null);

  const proxiedSrc = React.useMemo(() => {
    if (!src) return null;
    return buildIpfsImageProxyUrl(src, widthHint);
  }, [src, widthHint]);

  const effectiveSrc = React.useMemo(() => {
    if (!src) return null;
    if (fallbackFromSrc === src) return src;
    return proxiedSrc;
  }, [src, proxiedSrc, fallbackFromSrc]);

  const status: ImageStatus = !effectiveSrc || errorSrc === effectiveSrc
    ? "error"
    : loadedSrc === effectiveSrc
      ? "loaded"
      : "loading";

  React.useEffect(() => {
    if (!effectiveSrc) return;

    const img = imgRef.current;
    if (!img || !img.complete) return;

    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      if (img.naturalWidth > 0) {
        setLoadedSrc(effectiveSrc);
      } else {
        setErrorSrc(effectiveSrc);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [effectiveSrc]);

  const handleLoad = React.useCallback(async () => {
    if (!effectiveSrc) return;
    const img = imgRef.current;
    if (img && typeof img.decode === "function") {
      try {
        await img.decode();
      } catch {
        // Ignorar errores de decode si el navegador ya pintó o canceló
      }
    }
    setLoadedSrc(effectiveSrc);
  }, [effectiveSrc]);

  const handleError = React.useCallback(() => {
    if (!src || !effectiveSrc) return;
    if (effectiveSrc !== src && fallbackFromSrc !== src) {
      addBreadcrumb("ipfs_image", "proxy_fallback_to_direct");
      setFallbackFromSrc(src);
      return;
    }
    addBreadcrumb("ipfs_image", "image_load_failed");
    recordNonFatal(new Error("IPFS image load failed"), {
      area: "ipfs_image",
      action: `load_w${widthHint}`,
    });
    setErrorSrc(effectiveSrc);
  }, [src, effectiveSrc, fallbackFromSrc, widthHint]);

  if (!effectiveSrc || status === "error") {
    return (
      <div className={`${containerClassName} flex items-center justify-center text-xs font-mono text-muted-gray`}>
        {fallbackText}
      </div>
    );
  }

  return (
    <div className={containerClassName}>
      {status === "loading" && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-10 bg-obsidian overflow-hidden"
        >
          <div className="h-full w-full animate-pulse bg-charcoal/50" />
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={effectiveSrc}
        alt={alt}
        loading={loading}
        onLoad={handleLoad}
        onError={handleError}
        className={`${className} transition-opacity duration-300 ${
          status === "loaded" ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
