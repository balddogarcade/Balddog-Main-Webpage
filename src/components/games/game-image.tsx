"use client";

import * as React from "react";

type ImageStatus = "loading" | "loaded" | "error";

interface GameImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  containerClassName?: string;
  loading?: "eager" | "lazy";
  fallbackText?: string;
  widthHint?: number;
  preferThumb?: boolean;
}

export function GameImage({
  src,
  alt,
  className = "h-full w-full object-cover",
  containerClassName = "relative h-full w-full overflow-hidden bg-obsidian",
  loading = "eager",
  fallbackText = "SIN PORTADA",
  preferThumb = false,
}: GameImageProps) {
  const imgRef = React.useRef<HTMLImageElement | null>(null);
  const [loadedSrc, setLoadedSrc] = React.useState<string | null>(null);
  const [errorSrc, setErrorSrc] = React.useState<string | null>(null);
  const [thumbFailedFor, setThumbFailedFor] = React.useState<string | null>(null);

  const rawSrc = src?.trim() || null;
  const thumbCandidate =
    preferThumb && rawSrc && /\/images\/games\/[^/]+\/flyer\.webp(?:\?.*)?$/.test(rawSrc)
      ? rawSrc.replace(/\/flyer\.webp(\?.*)?$/, "/flyer-thumb.webp$1")
      : null;
  const effectiveSrc =
    thumbCandidate && thumbFailedFor !== rawSrc ? thumbCandidate : rawSrc;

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
    if (!effectiveSrc) return;
    if (thumbCandidate && effectiveSrc === thumbCandidate && rawSrc) {
      setThumbFailedFor(rawSrc);
      return;
    }
    setErrorSrc(effectiveSrc);
  }, [effectiveSrc, thumbCandidate, rawSrc]);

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
        decoding="async"
        onLoad={handleLoad}
        onError={handleError}
        className={`${className} transition-opacity duration-300 ${
          status === "loaded" ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
