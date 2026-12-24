import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { GameCard } from "@/components/games/game-card";
import { ReplayCard } from "@/components/replays/replay-card";
import { mockGames, mockReplays } from "@/stories/fixtures/arcade-mocks";
import {
  BrutalistHeaderCard,
  BrutalistHeaderReplayCard,
  DenseScrimCard,
  DenseScrimReplayCard,
  EditorialRailCard,
  EditorialReplayCard,
} from "./game-card-variants";

interface LabStoryArgs {
  variant: "A-rail" | "B-header" | "C-scrim";
  imageFit: "cover" | "contain";
  showRank: boolean;
}

const meta: Meta<LabStoryArgs> = {
  title: "Laboratorio/Rediseño Tarjetas A-B-C",
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "inline-radio",
      options: ["A-rail", "B-header", "C-scrim"],
    },
    imageFit: {
      control: "inline-radio",
      options: ["cover", "contain"],
    },
    showRank: {
      control: "boolean",
    },
  },
  args: {
    variant: "A-rail",
    imageFit: "cover",
    showRank: true,
  },
};

export default meta;
type Story = StoryObj<LabStoryArgs>;

export const CompareAllSideBySide: Story = {
  render: ({ imageFit, showRank }) => {
    const sample = mockGames[0];
    const rank = showRank ? 1 : undefined;
    return (
      <div className="space-y-6 max-w-screen-2xl">
        <div className="border-b border-charcoal pb-3">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-pure-white">
            Comparativa lado a lado — Editorial Arcade Brutalista
          </h2>
          <p className="text-xs font-mono text-muted-gray mt-1">
            Mismo juego (`{sample.title}`), paleta oficial y esquinas rectas `rounded-none`.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
          <div className="space-y-2">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-gray">
              Actual (Producción)
            </p>
            <GameCard game={sample} />
          </div>

          <div className="space-y-2">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-arcade-amber">
              Variante A — Poster + Zócalo Técnico
            </p>
            <EditorialRailCard game={sample} rank={rank} imageFit={imageFit} />
          </div>

          <div className="space-y-2">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-arcade-magenta">
              Variante B — Header Externo (Arte Limpio)
            </p>
            <BrutalistHeaderCard game={sample} rank={rank} imageFit={imageFit} />
          </div>

          <div className="space-y-2">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-pure-white">
              Variante C — Poster Cinematográfico Denso
            </p>
            <DenseScrimCard game={sample} rank={rank} imageFit={imageFit} />
          </div>
        </div>
      </div>
    );
  },
};

export const CatalogGridComparison: Story = {
  render: ({ variant, imageFit, showRank }) => {
    const CardComponent =
      variant === "B-header"
        ? BrutalistHeaderCard
        : variant === "C-scrim"
          ? DenseScrimCard
          : EditorialRailCard;

    return (
      <div className="space-y-4 max-w-screen-2xl">
        <p className="font-mono text-xs text-muted-gray">
          Usa los controles de abajo (`variant`, `imageFit`, `showRank`) para probar la grilla completa incluyendo título largo y fallback sin portada.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {mockGames.map((game, index) => (
            <CardComponent
              key={game.id}
              game={game}
              rank={showRank ? index + 1 : undefined}
              imageFit={imageFit}
            />
          ))}
        </div>
      </div>
    );
  },
};

export const ReplayCardComparison: Story = {
  render: () => {
    const sample = mockReplays[0];
    return (
      <div className="space-y-6 max-w-screen-2xl">
        <div className="border-b border-charcoal pb-3">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-pure-white">
            Comparativa ReplayCard — Actual vs. A / B / C
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
          <div className="space-y-2">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-gray">
              Actual (Producción)
            </p>
            <ReplayCard
              item={sample}
              copied={false}
              onShare={() => {}}
              onWatch={() => {}}
            />
          </div>

          <div className="space-y-2">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-arcade-amber">
              Variante A — Editorial Rail
            </p>
            <EditorialReplayCard item={sample} />
          </div>

          <div className="space-y-2">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-arcade-magenta">
              Variante B — Header Externo
            </p>
            <BrutalistHeaderReplayCard item={sample} />
          </div>

          <div className="space-y-2">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-pure-white">
              Variante C — Poster Denso
            </p>
            <DenseScrimReplayCard item={sample} />
          </div>
        </div>
      </div>
    );
  },
};
