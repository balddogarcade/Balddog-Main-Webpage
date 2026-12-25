import * as React from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  mockGameComplete,
  mockGameMinimalFallback,
  mockGameNeoGeoFree,
  mockGameTopRecords,
} from "@/stories/fixtures/game-detail-mocks";
import {
  GameActionLinksBar,
  GameControlsPanel,
  GameHistoryPanel,
  GameIconShowcase,
  GameIdentityHeader,
  GameLeaderboardPreview,
  GameMediaShowcase,
  GamePreservationPanel,
  GameShowcaseBanner,
  GameSpecsGrid,
  GameStatsGrid,
  GameVideoPanel,
} from "./game-detail-primitives";

const meta: Meta = {
  title: "Laboratorio/Detalle de Juego/Primitivos",
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
};

export default meta;
type Story = StoryObj;

export const IconShowcase: Story = {
  name: "IconShowcase (url_icon en múltiples escalas)",
  render: () => (
    <div className="space-y-6 max-w-4xl">
      <div className="space-y-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-magenta">
          Aliens (CPS1) · icono pixel-art real
        </span>
        <GameIconShowcase game={mockGameComplete} />
      </div>

      <div className="space-y-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-amber">
          Aero Fighters (NEOGEO) · icono pixel-art real
        </span>
        <GameIconShowcase game={mockGameNeoGeoFree} />
      </div>

      <div className="space-y-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-gray">
          Fallback sin icono (Gamepad2)
        </span>
        <GameIconShowcase game={mockGameMinimalFallback} />
      </div>
    </div>
  ),
};

export const ShowcaseBannerVariants: Story = {
  name: "ShowcaseBanner (4 presentaciones)",
  render: function BannerDemo() {
    const [copied, setCopied] = React.useState(false);
    const triggerShare = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    };

    return (
      <div className="space-y-6 max-w-5xl">
        {(
          [
            { key: "marquee", label: "Marquee centrado sobre backdrop difuminado" },
            { key: "ingame-backdrop", label: "In-Game backdrop con degradado" },
            { key: "split-marquee", label: "Split Marquee + Title Screen" },
            { key: "blueprint-fallback", label: "Blueprint Fallback (sin arte o minimal)" },
          ] as const
        ).map((variant) => (
          <div key={variant.key} className="space-y-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-silver-gray">
              {variant.label}
            </span>
            <div className="border border-charcoal">
              <GameShowcaseBanner
                game={mockGameComplete}
                variant={variant.key}
                copied={copied}
                onShare={triggerShare}
              />
            </div>
          </div>
        ))}
      </div>
    );
  },
};

export const IdentityHeaderVariants: Story = {
  name: "IdentityHeader (cover+icon / dual / icon-only)",
  render: () => (
    <div className="space-y-10 max-w-5xl">
      {(
        [
          {
            mode: "cover-plus-icon",
            label: "Cover sobresaliente + pixel icon en esquina y cabecera (Recomendado)",
            game: mockGameComplete,
          },
          {
            mode: "dual-artwork",
            label: "Dual Artwork (Cover + Marquee compacto + Icono)",
            game: mockGameNeoGeoFree,
          },
          {
            mode: "icon-only-compact",
            label: "Compacto solo Icono (ideal para ROMs sin portada)",
            game: mockGameMinimalFallback,
          },
        ] as const
      ).map((item) => (
        <div key={item.mode} className="space-y-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-magenta">
            {item.label}
          </span>
          <div className="border border-charcoal bg-carbon">
            <GameShowcaseBanner
              game={item.game}
              variant={item.mode === "icon-only-compact" ? "blueprint-fallback" : "marquee"}
            />
            <GameIdentityHeader
              game={item.game}
              artworkMode={item.mode}
            />
          </div>
        </div>
      ))}
    </div>
  ),
};

export const StatsGrid: Story = {
  name: "StatsGrid (2x4 rail y 4x2 horizontal)",
  render: () => (
    <div className="space-y-6 max-w-5xl">
      <GameStatsGrid game={mockGameComplete} columns={4} />
      <div className="max-w-sm">
        <GameStatsGrid game={mockGameNeoGeoFree} columns={2} />
      </div>
    </div>
  ),
};

export const ControlsPanel: Story = {
  name: "ControlsPanel (input + colores de botones)",
  render: () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
      <GameControlsPanel game={mockGameComplete} />
      <GameControlsPanel game={mockGameNeoGeoFree} />
    </div>
  ),
};

export const MediaShowcasePresentations: Story = {
  name: "MediaShowcase (bento / tabs-stage / archive-strip)",
  render: () => (
    <div className="space-y-8 max-w-5xl">
      <div className="space-y-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-magenta">
          Bento Grid (todos los artes en matriz flush)
        </span>
        <GameMediaShowcase game={mockGameComplete} presentation="bento-grid" />
      </div>

      <div className="space-y-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-amber">
          Tabs Stage (escenario principal + filmstrip)
        </span>
        <GameMediaShowcase game={mockGameNeoGeoFree} presentation="tabs-stage" />
      </div>

      <div className="space-y-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-silver-gray">
          Archive Strip (lista compacta con lightbox)
        </span>
        <GameMediaShowcase game={mockGameComplete} presentation="archive-strip" />
      </div>

      <div className="space-y-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-gray">
          Estado vacío (fallback sin imágenes)
        </span>
        <GameMediaShowcase game={mockGameMinimalFallback} presentation="bento-grid" />
      </div>
    </div>
  ),
};

export const SpecsAndPreservation: Story = {
  name: "SpecsGrid & PreservationPanel",
  render: () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl items-start">
      <GameSpecsGrid game={mockGameComplete} />
      <GamePreservationPanel game={mockGameComplete} />
    </div>
  ),
};

export const HistoryAndVideo: Story = {
  name: "HistoryPanel & VideoPanel (click-to-play)",
  render: () => (
    <div className="space-y-6 max-w-4xl">
      <GameVideoPanel game={mockGameComplete} />
      <GameHistoryPanel game={mockGameComplete} />
    </div>
  ),
};

export const ActionLinksAndLeaderboard: Story = {
  name: "ActionLinksBar & LeaderboardPreview",
  render: () => (
    <div className="space-y-6 max-w-5xl">
      <GameLeaderboardPreview records={mockGameTopRecords} />
      <GameActionLinksBar game={mockGameComplete} />
    </div>
  ),
};
