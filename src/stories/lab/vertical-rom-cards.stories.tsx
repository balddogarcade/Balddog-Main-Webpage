import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { mockGames } from "@/stories/fixtures/arcade-mocks";
import {
  BentoCollageCard,
  InsetPreviewCard,
  StorefrontVerticalCard,
  TriptychDossierCard,
} from "./vertical-rom-cards";

const meta: Meta = {
  title: "Laboratorio/Tarjetas Verticales Multi-Asset",
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
};

export default meta;
type Story = StoryObj;

export const Compare4Verticals: Story = {
  render: () => {
    const sample = mockGames[0];
    return (
      <div className="space-y-8 max-w-screen-2xl">
        <header className="border-b border-white/[0.08] pb-4">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white/95">
            4 Tarjetas Verticales · Icono + Portada + Captura Interna
          </h1>
          <p className="font-mono text-xs text-white/50 mt-1">
            Sin efectos de hover pesados. Todo visible en reposo y optimizado para grilla móvil (2 cols) y desktop (4–5 cols).
          </p>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-amber">
              V1 · Tríptico Editorial
            </span>
            <TriptychDossierCard game={sample} />
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/80">
              V2 · Bento Collage (60/40)
            </span>
            <BentoCollageCard game={sample} />
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-magenta">
              V3 · Museum Plaque (Ventana Flotante)
            </span>
            <InsetPreviewCard game={sample} />
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/80">
              V4 · Storefront Mobile-First
            </span>
            <StorefrontVerticalCard game={sample} />
          </div>
        </div>
      </div>
    );
  },
};

export const Mobile2ColumnPreview: Story = {
  render: () => {
    const items = mockGames.slice(0, 4);
    return (
      <div className="space-y-10">
        <p className="font-mono text-xs text-white/50">
          Simulación exacta de viewport móvil (`390px`, grilla de 2 columnas con `gap-3`).
        </p>

        <div className="flex flex-wrap gap-8 items-start">
          <div className="w-[374px] border border-white/[0.1] bg-obsidian p-3 space-y-3">
            <div className="font-mono text-[10px] uppercase tracking-widest text-arcade-amber">
              V1 · Tríptico Editorial (Mobile 2 cols)
            </div>
            <div className="grid grid-cols-2 gap-3">
              {items.slice(0, 2).map((g) => (
                <TriptychDossierCard key={g.id} game={g} />
              ))}
            </div>
          </div>

          <div className="w-[374px] border border-white/[0.1] bg-obsidian p-3 space-y-3">
            <div className="font-mono text-[10px] uppercase tracking-widest text-white/80">
              V2 · Bento Collage (Mobile 2 cols)
            </div>
            <div className="grid grid-cols-2 gap-3">
              {items.slice(0, 2).map((g) => (
                <BentoCollageCard key={g.id} game={g} />
              ))}
            </div>
          </div>

          <div className="w-[374px] border border-white/[0.1] bg-obsidian p-3 space-y-3">
            <div className="font-mono text-[10px] uppercase tracking-widest text-arcade-magenta">
              V3 · Museum Plaque (Mobile 2 cols)
            </div>
            <div className="grid grid-cols-2 gap-3">
              {items.slice(0, 2).map((g) => (
                <InsetPreviewCard key={g.id} game={g} />
              ))}
            </div>
          </div>

          <div className="w-[374px] border border-white/[0.1] bg-obsidian p-3 space-y-3">
            <div className="font-mono text-[10px] uppercase tracking-widest text-white/80">
              V4 · Storefront (Mobile 2 cols)
            </div>
            <div className="grid grid-cols-2 gap-3">
              {items.slice(0, 2).map((g) => (
                <StorefrontVerticalCard key={g.id} game={g} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  },
};

export const V1TriptychGrid: Story = {
  render: () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 max-w-screen-2xl">
      {mockGames.map((game) => (
        <TriptychDossierCard key={game.id} game={game} />
      ))}
    </div>
  ),
};

export const V2BentoGrid: Story = {
  render: () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 max-w-screen-2xl">
      {mockGames.map((game) => (
        <BentoCollageCard key={game.id} game={game} />
      ))}
    </div>
  ),
};

export const V3InsetPreviewGrid: Story = {
  render: () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 max-w-screen-2xl">
      {mockGames.map((game) => (
        <InsetPreviewCard key={game.id} game={game} />
      ))}
    </div>
  ),
};

export const V4StorefrontGrid: Story = {
  render: () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 max-w-screen-2xl">
      {mockGames.map((game) => (
        <StorefrontVerticalCard key={game.id} game={game} />
      ))}
    </div>
  ),
};
