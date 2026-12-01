import * as React from "react";
import Image from "next/image";
import { Sparkles, Layers, HeartHandshake, Trophy, Award } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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

export function Philosophy() {
  return (
    <section id="philosophy" className="py-20 lg:py-28 border-b border-charcoal/60 bg-carbon/50 relative overflow-hidden">
      {/* Reused community background image + dark overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0 bg-[url('/images/bg_numeros.webp')] bg-cover bg-center bg-no-repeat"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0 bg-obsidian/75"
      />

      <div className="relative z-10 mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left Column: Mascot Portrait Stage */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-sm sm:max-w-md aspect-square rounded-none overflow-hidden border-2 border-charcoal bg-carbon p-2 shadow-2xl group hover:border-arcade-magenta/50 transition-colors">
              <div className="relative w-full h-full rounded-none overflow-hidden bg-obsidian">
                <Image
                  src="/images/mascot-portrait.webp"
                  alt="CHOPPER, Mascota Doberman Calvo - bald.dog ARCADE"
                  fill
                  unoptimized
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                  sizes="(max-width: 768px) 100vw, 400px"
                />
                
                <div className="absolute inset-x-3 bottom-3 rounded-none border border-charcoal bg-obsidian/90 p-3 backdrop-blur-md flex items-center justify-between">
                  <div>
                    <span className="font-display text-xs font-bold uppercase tracking-wider text-pure-white block">
                      CHOPPER — Perro Calvo
                    </span>
                    <span className="text-[10px] text-muted-gray font-mono">
                      Guardián del código y las partidas
                    </span>
                  </div>
                  <Badge variant="mono" className="text-[10px]">
                    OFFICIAL
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Editorial Philosophy */}
          <div className="lg:col-span-7 flex flex-col items-start space-y-6">
            <Badge variant="mono" className="border-steel text-silver-gray px-3 py-1">
              <Sparkles className="h-3 w-3 mr-1.5 text-arcade-amber" />
              <span>DISEÑO EDITORIAL ARCADE</span>
            </Badge>

            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-pure-white leading-tight">
              Sin ruido de luces de neón en la interfaz. El póster del juego manda.
            </h2>

            <p className="font-sans text-base sm:text-lg text-silver-gray leading-relaxed">
              La mayoría de frontends modernos saturan la vista con colores estridentes y menús sobrecargados. En <strong className="text-pure-white">bald.dog ARCADE</strong> apostamos por una estética editorial sobria en escala de grises sobre negros puros.
            </p>

            <p className="font-sans text-sm sm:text-base text-muted-gray leading-relaxed">
              Al retirar el cromo decorativo, los auténticos flyers arcade en relación vertical 3:4 y el pixel art cobran el protagonismo que merecen. Una experiencia de galería concebida para deleitar a los entusiastas del arcade clásico en pantallas móviles de alta resolución.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full pt-4">
              <div className="p-4 rounded-none border border-charcoal bg-graphite/40">
                <div className="flex items-center gap-2 mb-1.5">
                  <Layers className="h-4 w-4 text-pure-white" />
                  <span className="font-display text-sm font-bold text-pure-white">Poster-First 3:4</span>
                </div>
                <p className="text-xs text-muted-gray leading-relaxed">
                  Flyers y afiches completos sin recortes arbitrarios, respetando el formato impreso histórico.
                </p>
              </div>

              <div className="p-4 rounded-none border border-charcoal bg-graphite/40">
                <div className="flex items-center gap-2 mb-1.5">
                  <HeartHandshake className="h-4 w-4 text-arcade-magenta" />
                  <span className="font-display text-sm font-bold text-pure-white">Comunidad & Código Libre</span>
                </div>
                <p className="text-xs text-muted-gray leading-relaxed">
                  Desarrollado bajo licencia abierta GPL-3.0 con pasión colectiva por la preservación retro.
                </p>
              </div>
            </div>

          </div>

        </div>

        {/* Ranking Tiers & Profile Badges */}
        <div className="mt-16 pt-12 border-t border-charcoal/70 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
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
                  className="p-3 rounded-none border border-charcoal bg-graphite/40 flex items-center gap-2.5"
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

          <div className="space-y-4">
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
                  className="p-3 rounded-none border border-charcoal bg-graphite/40"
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
    </section>
  );
}
