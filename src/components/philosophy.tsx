import * as React from "react";
import Image from "next/image";
import {
  Award,
  BookOpen,
  CalendarClock,
  Crown,
  Server,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrackedLink } from "@/components/tracked-link";
import { getArcadeRank } from "@/lib/arcade-profile";

const RANK_TIERS = [0, 150, 450, 900, 1500, 2000].map((pts) =>
  getArcadeRank(pts)
);

const PROFILE_BADGES = [
  {
    title: "REY DEL ARCADE",
    criteria: "Ocupar el puesto #1 en el ranking 1CC de al menos 1 juego.",
  },
  {
    title: "PODIO",
    criteria: "Alcanzar el Top 3 (#1–#3) en al menos 1 juego.",
  },
  {
    title: "1CC MASTER",
    criteria: "Registrar al menos 1 récord 1CC validado (1 crédito).",
  },
  {
    title: "REPLAY VERIFICADO",
    criteria: "Contar con al menos 1 replay auditado y verificado.",
  },
  {
    title: "VETERANO",
    criteria: "Horas totales jugadas: Bronce (25h), Plata (100h), Oro (250h).",
  },
  {
    title: "ANFITRIÓN NETPLAY",
    criteria: "Partidas multijugador en sala: Bronce (25), Plata (100), Oro (250).",
  },
];

const SUPPORTER_HIGHLIGHTS = [
  {
    icon: Server,
    iconColor: "text-arcade-cyan",
    title: "Mantiene el proyecto en pie",
    description:
      "Tu aporte financia servidores, almacenamiento de replays, distribución de la app y gastos operativos.",
  },
  {
    icon: Crown,
    iconColor: "text-arcade-amber",
    title: "Insignia visual 👑",
    description:
      "Luce la corona junto a tu nombre de usuario en perfiles, rankings, repeticiones y barra de navegación.",
  },
  {
    icon: ShieldCheck,
    iconColor: "text-emerald-400",
    title: "Sin ventajas ni Pay-to-Win",
    description:
      "No otorga puntos extra, prioridad en rankings 1CC ni beneficios jugables. Competencia justa para todos.",
  },
  {
    icon: CalendarClock,
    iconColor: "text-arcade-magenta",
    title: "Abonos flexibles de 30 días",
    description:
      "$5.000 CLP / mes acumulables vía Flow Chile, sin cobros automáticos sorpresa.",
  },
];

export function Philosophy() {
  return (
    <section
      id="philosophy"
      className="relative overflow-hidden border-b border-charcoal/60 bg-obsidian py-20 lg:py-28"
    >
      {/* Full-bleed Supporter artwork with minimal Hero-style shading */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0"
      >
        <Image
          src="/images/suscripcion_web_bg.webp"
          alt=""
          fill
          unoptimized
          sizes="100vw"
          className="object-cover object-right lg:object-center"
        />
        {/* Light mobile scrim for text legibility */}
        <div className="absolute inset-0 bg-obsidian/35 lg:bg-transparent" />
        {/* Left-only gradient behind copy (zero overlay on right 40%) */}
        <div className="absolute inset-y-0 left-0 w-full lg:w-3/5 bg-gradient-to-r from-obsidian/75 via-obsidian/35 to-transparent" />
        {/* Top and bottom edge fades */}
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-obsidian/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-obsidian/85 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          {/* Left Column Only: Supporter Pitch, Benefits, Fair Play & CTAs */}
          <div className="lg:col-span-7 flex flex-col items-start space-y-6 text-left">
            <Badge
              variant="mono"
              className="border-arcade-amber/50 bg-arcade-amber/10 text-arcade-amber px-3 py-1 backdrop-blur-sm"
            >
              <Crown className="h-3 w-3 mr-1.5" />
              <span>MEMBRESÍA SUPPORTER • $5.000 CLP / MES</span>
            </Badge>

            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-pure-white leading-tight">
              Apoya el salón arcade. Mantén vivos los servidores.
            </h2>

            <p className="font-sans text-base sm:text-lg text-silver-gray leading-relaxed max-w-2xl">
              <strong className="text-pure-white">bald.dog ARCADE</strong> se
              sostiene gracias a su comunidad. Al convertirte en{" "}
              <strong className="text-arcade-amber">Supporter</strong>, ayudas
              directamente a cubrir el hosting, almacenamiento de replays y
              costos de infraestructura sin publicidad ni paywalls.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full pt-1">
              {SUPPORTER_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-4 rounded-none border border-charcoal bg-obsidian/75 backdrop-blur-sm"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <Icon className={`h-4 w-4 ${item.iconColor}`} />
                      <span className="font-display text-sm font-bold text-pure-white">
                        {item.title}
                      </span>
                    </div>
                    <p className="text-xs text-silver-gray leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 w-full sm:w-auto pt-2">
              <TrackedLink
                href="/profile?tab=supporter"
                source="supporter_section_cta"
                label="Convertirme en Supporter"
              >
                <Button
                  variant="default"
                  size="lg"
                  className="gap-3 w-full sm:w-auto h-14 px-8 text-base font-display font-bold uppercase tracking-wider bg-arcade-amber text-pure-black hover:bg-amber-400"
                >
                  <Crown className="h-5 w-5" />
                  <span>Convertirme en Supporter</span>
                </Button>
              </TrackedLink>

              <TrackedLink
                href="/wiki?article=supporter"
                source="supporter_section_cta"
                label="Más info en la Wiki"
              >
                <Button
                  variant="secondary"
                  size="lg"
                  className="gap-3 w-full sm:w-auto h-14 px-7 text-base"
                >
                  <BookOpen className="h-5 w-5" />
                  <span>Más info en la Wiki</span>
                </Button>
              </TrackedLink>
            </div>

            {/* Preserved: Global Ranking Tiers & Profile Badges (inside left column) */}
            <div className="w-full pt-8 mt-4 border-t border-charcoal/70 space-y-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-arcade-amber" />
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
                    Niveles del Ranking Global
                  </h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {RANK_TIERS.map((rank) => (
                    <div
                      key={rank.title}
                      className="p-3 rounded-none border border-charcoal bg-obsidian/75 backdrop-blur-sm flex items-center gap-2.5"
                    >
                      <span className="text-xl leading-none" aria-hidden="true">
                        {rank.emoji}
                      </span>
                      <div className="min-w-0">
                        <span className="font-display text-xs font-bold text-pure-white block truncate">
                          {rank.title}
                        </span>
                        <span className="font-mono text-[11px] text-muted-gray">
                          {rank.minPoints.toLocaleString("es-ES")}+ PTS
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-arcade-cyan" />
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
                    Insignias de Perfil
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PROFILE_BADGES.map((badge) => (
                    <div
                      key={badge.title}
                      className="p-3 rounded-none border border-charcoal bg-obsidian/75 backdrop-blur-sm"
                    >
                      <span className="font-display text-xs font-bold text-pure-white block mb-0.5">
                        {badge.title}
                      </span>
                      <p className="text-[11px] text-muted-gray leading-relaxed">
                        {badge.criteria}
                      </p>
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
