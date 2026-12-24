import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { mockGames } from "@/stories/fixtures/arcade-mocks";
import {
  GlassShowcaseCard,
  MarqueeCapsuleCard,
  ShockboxCartridgeCard,
  SpecSheetRomCard,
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
