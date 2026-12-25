import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { mockRankingStats } from "@/stories/fixtures/arcade-mocks";
import {
  type MostDownloadedVariant,
  StructuredMostDownloadedCard,
} from "./most-downloaded-card";

interface MostDownloadedStoryArgs {
  variant: MostDownloadedVariant;
  rank: number;
}

const meta: Meta<MostDownloadedStoryArgs> = {
  title: "Laboratorio/Most Downloaded Card",
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
  argTypes: {
    variant: {
      control: "inline-radio",
      options: ["bar", "clean"],
      description: "V1 con barra h-6 (simétrica a MostPlayedCard) vs. V2 solo contador",
    },
    rank: {
      control: { type: "number", min: 1, max: 12 },
      description: "Posición en el ranking Top 12",
    },
  },
  args: {
    variant: "bar",
    rank: 1,
  },
};

export default meta;
type Story = StoryObj<MostDownloadedStoryArgs>;

const maxDownloads = mockRankingStats[0].download_count;

export const Comparison: Story = {
  render: () => (
    <div className="space-y-6 max-w-4xl">
      <header className="border-b border-charcoal pb-3">
        <h2 className="font-display text-lg font-bold text-pure-white">
          Comparativa Top 12 Más Descargados — V1 (`bar h-6`) vs. V2 (`clean`)
        </h2>
        <p className="font-mono text-xs text-muted-gray mt-1">
          Icono del juego arriba a la izquierda, posición con llama arriba a la derecha, y enfoque en total de descargas.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div className="space-y-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-magenta">
            V1 · bar (h-6 + % al mismo tamaño)
          </span>
          <StructuredMostDownloadedCard
            game={mockRankingStats[0]}
            rank={1}
            maxDownloads={maxDownloads}
            variant="bar"
          />
        </div>

        <div className="space-y-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-amber">
            V2 · clean (solo contador protagonista)
          </span>
          <StructuredMostDownloadedCard
            game={mockRankingStats[0]}
            rank={1}
            maxDownloads={maxDownloads}
            variant="clean"
          />
        </div>
      </div>
    </div>
  ),
};

export const FourColumnGrid: Story = {
  render: ({ variant }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-w-screen-2xl">
      {mockRankingStats.slice(0, 4).map((game, idx) => (
        <StructuredMostDownloadedCard
          key={game.slug}
          game={game}
          rank={idx + 1}
          maxDownloads={maxDownloads}
          variant={variant}
        />
      ))}
    </div>
  ),
};

export const RankStates: Story = {
  render: ({ variant }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-w-screen-2xl">
      <StructuredMostDownloadedCard
        game={mockRankingStats[0]}
        rank={1}
        maxDownloads={maxDownloads}
        variant={variant}
      />
      <StructuredMostDownloadedCard
        game={mockRankingStats[1]}
        rank={2}
        maxDownloads={maxDownloads}
        variant={variant}
      />
      <StructuredMostDownloadedCard
        game={mockRankingStats[2]}
        rank={3}
        maxDownloads={maxDownloads}
        variant={variant}
      />
      <StructuredMostDownloadedCard
        game={mockRankingStats[4]}
        rank={6}
        maxDownloads={maxDownloads}
        variant={variant}
      />
    </div>
  ),
};
