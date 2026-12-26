"use client";

import * as React from "react";
import type { Locale } from "@/i18n/config";

export const COMMON_COUNTRIES = [
  { code: "", label: "Sin país" },
  { code: "AR", label: "Argentina" },
  { code: "BO", label: "Bolivia" },
  { code: "BR", label: "Brasil" },
  { code: "CA", label: "Canadá" },
  { code: "CL", label: "Chile" },
  { code: "CO", label: "Colombia" },
  { code: "CR", label: "Costa Rica" },
  { code: "CU", label: "Cuba" },
  { code: "DE", label: "Alemania" },
  { code: "DO", label: "Rep. Dominicana" },
  { code: "EC", label: "Ecuador" },
  { code: "ES", label: "España" },
  { code: "FR", label: "Francia" },
  { code: "GB", label: "Reino Unido" },
  { code: "GT", label: "Guatemala" },
  { code: "HN", label: "Honduras" },
  { code: "IT", label: "Italia" },
  { code: "JP", label: "Japón" },
  { code: "MX", label: "México" },
  { code: "NI", label: "Nicaragua" },
  { code: "PA", label: "Panamá" },
  { code: "PE", label: "Perú" },
  { code: "PR", label: "Puerto Rico" },
  { code: "PY", label: "Paraguay" },
  { code: "SV", label: "El Salvador" },
  { code: "US", label: "Estados Unidos" },
  { code: "UY", label: "Uruguay" },
  { code: "VE", label: "Venezuela" },
] as const;

const COUNTRY_LABELS_EN: Record<string, string> = {
  "": "No country",
  BR: "Brazil",
  CA: "Canada",
  DE: "Germany",
  DO: "Dominican Republic",
  ES: "Spain",
  FR: "France",
  GB: "United Kingdom",
  IT: "Italy",
  JP: "Japan",
  MX: "Mexico",
  PE: "Peru",
  PR: "Puerto Rico",
  US: "United States",
};

export function getCommonCountries(locale: Locale = "es") {
  if (locale === "es") return COMMON_COUNTRIES;
  return COMMON_COUNTRIES.map((c) => ({
    code: c.code,
    label: COUNTRY_LABELS_EN[c.code] ?? c.label,
  }));
}

export function CountryFlag({
  code,
  className = "h-3.5 w-5 inline-block shrink-0 border border-charcoal",
}: {
  code: string | null | undefined;
  className?: string;
}) {
  const [failedCode, setFailedCode] = React.useState<string | null>(null);
  const upper = code?.trim().toUpperCase();
  if (!upper || upper.length !== 2 || !/^[A-Z]{2}$/.test(upper)) return null;

  if (failedCode === upper) {
    return (
      <span className="text-[10px] font-mono text-muted-gray uppercase">
        [{upper}]
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/flags/${upper}.svg`}
      alt={upper}
      loading="lazy"
      decoding="async"
      onError={() => setFailedCode(upper)}
      className={className}
    />
  );
}
