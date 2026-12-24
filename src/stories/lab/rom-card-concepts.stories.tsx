import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { mockGames } from "@/stories/fixtures/arcade-mocks";
import {
  GlassShowcaseCard,
  MarqueeCapsuleCard,
  MarqueeCapsulePosterCard,
  ShockboxCartridgeCard,
  SpecSheetRomCard,
  StructuredRomCard,
} from "./rom-card-concepts";

const meta: Meta = {
  title: "Laboratorio/Conceptos ROM Avanzados",
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
};

export default meta;
type Story = StoryObj;

export const AllFourConcepts: Story = {
  render: () => {
    const sample = mockGames[0];
    return (
      <div className="space-y-12 max-w-screen-xl">
        <header className="border-b border-charcoal pb-4">
          <h1 className="font-display text-2xl font-bold tracking-tight text-pure-white">
            4 Arquitecturas Distintas de Tarjetas ROM (Multi-Asset Real)
          </h1>
          <p className="font-mono text-xs text-muted-gray mt-1">
            Aprovechan los assets reales en <code className="text-silver-gray">/images/games/&lt;slug&gt;/</code>:{" "}
            <span className="text-arcade-amber">marquee.webp</span>,{" "}
            <span className="text-arcade-magenta">ingame.webp</span>,{" "}
            <span className="text-pure-white">icon.webp</span> y portada vertical. Pasa el mouse por cada tarjeta para ver su interacción.
          </p>
        </header>

        {/* Row 1: Vertical collector cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-start">
          <div className="space-y-3">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-amber">
                Concepto 01 · Hardware Packaging
              </span>
              <h2 className="font-display text-base font-bold text-pure-white">
                MVS Shockbox (Lomo Vertical + Hover In-Game)
              </h2>
            </div>
            <div className="max-w-[290px]">
              <ShockboxCartridgeCard game={sample} rank={1} />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-magenta">
                Concepto 04 · Art-First + Glass Drawer
              </span>
              <h2 className="font-display text-base font-bold text-pure-white">
                Showcase Minimal (Drawer con Preview en Hover)
              </h2>
            </div>
            <div className="max-w-[270px]">
              <GlassShowcaseCard game={sample} rank={1} />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-pure-white">
                Concepto 02 · Landscape Arcade
              </span>
              <h2 className="font-display text-base font-bold text-pure-white">
                Marquee Capsule (Marquesina + Gameplay + Icon)
              </h2>
            </div>
            <MarqueeCapsuleCard game={sample} rank={1} />
          </div>
        </section>

        {/* Row 2: Horizontal Spec Sheet */}
        <section className="space-y-3 max-w-2xl">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-silver-gray">
              Concepto 03 · Archivo Técnico Industrial
            </span>
            <h2 className="font-display text-base font-bold text-pure-white">
              Spec Sheet ROM Dossier (Asimétrica + Tabla + Barcode CRC)
            </h2>
          </div>
          <SpecSheetRomCard game={sample} rank={1} />
        </section>
      </div>
    );
  },
};

export const ShockboxGrid: Story = {
  render: () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-screen-2xl">
      {mockGames.slice(0, 4).map((game, i) => (
        <ShockboxCartridgeCard key={game.id} game={game} rank={i + 1} />
      ))}
    </div>
  ),
};

export const MarqueeCapsuleGrid: Story = {
  render: () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-screen-2xl">
      {mockGames.slice(0, 6).map((game, i) => (
        <MarqueeCapsuleCard key={game.id} game={game} rank={i + 1} />
      ))}
    </div>
  ),
};

export const MarqueeCapsuleWithCover: Story = {
  render: () => {
    const sample = mockGames.find((g) => g.slug === "altbeast") ?? mockGames[0];
    return (
      <div className="space-y-10 max-w-screen-2xl">
        <section className="space-y-4">
          <div className="border-b border-charcoal pb-3">
            <h2 className="font-display text-lg font-bold text-pure-white">
              Capsule Tags + Portada Vertical Grande + Botón Jugar
            </h2>
            <p className="font-mono text-xs text-muted-gray mt-1">
              Sin marquesina arriba: la cabecera agrupa todas las etiquetas técnicas, la portada vertical sobresale más sobre <code className="text-arcade-magenta">ingame.webp</code> y el botón <span className="text-arcade-magenta font-bold">JUGAR</span> ocupa la esquina inferior derecha.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl">
            <div className="space-y-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-gray">
                Anterior (con icon.webp)
              </span>
              <MarqueeCapsuleCard game={sample} rank={4} />
            </div>
            <div className="space-y-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-magenta">
                Nueva (portada vertical sobresaliente)
              </span>
              <MarqueeCapsulePosterCard game={sample} rank={4} />
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-silver-gray">
            Grilla completa (6 juegos)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {mockGames.slice(0, 6).map((game, i) => (
              <MarqueeCapsulePosterCard key={game.id} game={game} rank={i + 1} />
            ))}
          </div>
        </section>
      </div>
    );
  },
};

export const StructuredRomCardDemo: Story = {
  render: () => {
    const sample = mockGames.find((g) => g.slug === "altbeast") ?? mockGames[0];
    return (
      <div className="space-y-10 max-w-screen-2xl">
        <section className="space-y-4">
          <div className="border-b border-charcoal pb-3">
            <h2 className="font-display text-lg font-bold text-pure-white">
              Structured ROM Card — Título en Cabecera + Todo Encajado en Estructura
            </h2>
            <p className="font-mono text-xs text-muted-gray mt-1">
              Sin elementos flotando sueltos: título en cabecera, <code className="text-arcade-magenta">ingame.webp</code> despejada, portada en celda izquierda, y etiquetas + botón <span className="text-arcade-magenta font-bold">JUGAR</span> integrados a la derecha.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl">
            <div className="space-y-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-gray">
                Anterior (sin modificar)
              </span>
              <MarqueeCapsulePosterCard game={sample} rank={4} />
            </div>
            <div className="space-y-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-magenta">
                Nueva (Structured ROM Card)
              </span>
              <StructuredRomCard game={sample} rank={4} />
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-silver-gray">
            Grilla completa (6 juegos)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {mockGames.slice(0, 6).map((game, i) => (
              <StructuredRomCard key={game.id} game={game} rank={i + 1} />
            ))}
          </div>
        </section>
      </div>
    );
  },
};

export const SpecSheetArchiveGrid: Story = {
  render: () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 max-w-screen-2xl">
      {mockGames.slice(0, 6).map((game, i) => (
        <SpecSheetRomCard key={game.id} game={game} rank={i + 1} />
      ))}
    </div>
  ),
};

export const GlassShowcaseGrid: Story = {
  render: () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 max-w-screen-2xl">
      {mockGames.slice(0, 5).map((game, i) => (
        <GlassShowcaseCard key={game.id} game={game} rank={i + 1} />
      ))}
    </div>
  ),
};
