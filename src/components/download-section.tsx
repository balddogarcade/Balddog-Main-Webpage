"use client";

import * as React from "react";
import Image from "next/image";
import {
  Download,
  ExternalLink,
  QrCode,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { trackDownload, trackNavigation } from "@/lib/analytics";
import { useTranslation } from "@/components/i18n/locale-context";

export function DownloadSection() {
  const { t } = useTranslation();

  const buildSpecs = [
    { label: t.home.download.specAppId, value: "dog.bald.arcade", valueClass: "text-pure-white" },
    { label: t.home.download.specArch, value: "arm64-v8a", valueClass: "text-pure-white" },
    { label: t.home.download.specApkSize, value: "~88.6 MB", valueClass: "text-arcade-magenta font-bold" },
    { label: t.home.download.specMinAndroid, value: "Android 8.0 (API 26+)", valueClass: "text-pure-white" },
    { label: t.home.download.specNativeCore, value: "libbalddog_android.so", valueClass: "text-silver-gray" },
    { label: t.home.download.specRetroEngine, value: "libfbneo_libretro.so", valueClass: "text-silver-gray" },
    { label: t.home.download.specDistribution, value: "GitHub Releases + In-App Updater", valueClass: "text-pure-white" },
    { label: t.home.download.specLicense, value: "MIT / Open Source", valueClass: "text-emerald-400" },
  ];
  const directApkUrl =
    "https://github.com/balddogarcade/Balddog-Android-App/releases/latest/download/app-release.apk";
  const releasePageUrl =
    "https://github.com/balddogarcade/Balddog-Android-App/releases/latest";

  return (
    <section
      id="download"
      className="relative overflow-hidden border-b border-charcoal/60 bg-obsidian py-20 lg:py-28"
    >
      {/* Full-bleed Download artwork with minimal Hero-style shading on the right */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0"
      >
        <Image
          src="/images/descarga_web_bg.webp"
          alt=""
          fill
          unoptimized
          sizes="100vw"
          className="object-cover object-left lg:object-center"
        />
        {/* Light mobile scrim for text legibility */}
        <div className="absolute inset-0 bg-obsidian/35 lg:bg-transparent" />
        {/* Right-only gradient behind copy (zero overlay on left 40%) */}
        <div className="absolute inset-y-0 right-0 w-full lg:w-3/5 bg-gradient-to-l from-obsidian/80 via-obsidian/40 to-transparent" />
        {/* Top and bottom edge fades */}
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-obsidian/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-obsidian/85 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          {/* Right Column Only: Header, QR + Download CTAs & Specs */}
          <div className="lg:col-start-7 lg:col-span-6 flex flex-col items-start space-y-6 text-left">
            <div className="w-full flex flex-col items-start lg:items-end text-left lg:text-right space-y-4">
              <Badge
                variant="arcade"
                className="px-3.5 py-1 text-xs backdrop-blur-sm"
              >
                {t.home.download.badge}
              </Badge>

              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-pure-white leading-tight">
                {t.home.download.heading}
              </h2>

              <p className="font-sans text-base sm:text-lg text-silver-gray leading-relaxed max-w-2xl">
                {t.home.download.descriptionPrefix}{" "}
                <code className="font-mono text-pure-white">app-release.apk</code>{" "}
                {t.home.download.descriptionSuffix}
              </p>
            </div>

            {/* Primary Download & QR Card */}
            <div className="w-full p-5 sm:p-6 rounded-none border border-charcoal bg-obsidian/75 backdrop-blur-sm space-y-5">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                {/* QR Code */}
                <div className="flex flex-col items-center shrink-0">
                  <div className="p-3 rounded-none bg-pure-white border-2 border-pure-white shadow-2xl">
                    <QRCodeSVG
                      value={directApkUrl}
                      size={128}
                      level="H"
                      includeMargin={false}
                      fgColor="#050506"
                      bgColor="#FAFAFA"
                    />
                  </div>
                  <span className="mt-2 text-[11px] font-mono text-muted-gray flex items-center gap-1">
                    <QrCode className="h-3.5 w-3.5 text-arcade-magenta" />
                    <span>{t.home.download.scanWithPhone}</span>
                  </span>
                </div>

                {/* CTAs & Build Verification */}
                <div className="flex flex-col items-center sm:items-start text-center sm:text-left space-y-3.5 min-w-0 flex-1">
                  <div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-pure-white">
                      app-release.apk
                    </h3>
                    <p className="text-xs sm:text-sm text-silver-gray mt-1">
                      {t.home.download.apkSpecsLine}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 w-full">
                    <a
                      href={directApkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackDownload(
                          "app-release.apk",
                          "download_section",
                          directApkUrl
                        )
                      }
                      className="w-full sm:w-auto"
                    >
                      <Button
                        variant="default"
                        size="lg"
                        className="gap-2.5 w-full sm:w-auto h-13 px-7 text-sm font-display font-bold uppercase tracking-wider whitespace-nowrap"
                      >
                        <Download className="h-4 w-4 shrink-0" />
                        <span>{t.home.download.downloadApk}</span>
                      </Button>
                    </a>
                    <a
                      href={releasePageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackNavigation(
                          releasePageUrl,
                          "download_section",
                          t.home.download.viewReleaseGithub,
                          true
                        )
                      }
                      className="w-full sm:w-auto"
                    >
                      <Button
                        variant="secondary"
                        size="lg"
                        className="gap-2.5 w-full sm:w-auto h-13 px-6 text-sm whitespace-nowrap"
                      >
                        <ExternalLink className="h-4 w-4 shrink-0" />
                        <span>{t.home.download.viewReleaseGithub}</span>
                      </Button>
                    </a>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-muted-gray">
                    <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>
                      {t.home.download.verificationLine}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Technical Specs inside Right Column */}
            <div className="w-full">
              <div className="p-4 sm:p-5 rounded-none border border-charcoal bg-obsidian/75 backdrop-blur-sm space-y-3">
                <div className="flex items-center justify-between pb-2.5 border-b border-charcoal">
                  <div className="flex items-center gap-2">
                    <Terminal className="h-4 w-4 text-arcade-amber" />
                    <span className="font-display text-xs font-bold uppercase tracking-wider text-pure-white">
                      {t.home.download.buildSpecsTitle}
                    </span>
                  </div>
                  <a
                    href="https://github.com/balddogarcade/Balddog-Android-App/releases"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-mono text-silver-gray hover:text-pure-white inline-flex items-center gap-1 transition-colors"
                  >
                    <span>{t.home.download.changelog}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 font-mono text-xs">
                  {buildSpecs.map((spec) => (
                    <div
                      key={spec.label}
                      className="flex justify-between items-center gap-2 py-1 border-b border-charcoal/40"
                    >
                      <span className="text-muted-gray">{spec.label}</span>
                      <span className={`truncate ${spec.valueClass}`}>
                        {spec.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
