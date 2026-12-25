import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { mockRankingStats } from "@/stories/fixtures/arcade-mocks";
import {
  type ProgressBarStyle,
  StructuredMostPlayedCard,
} from "./most-played-card";

interface MostPlayedStoryArgs {
  barStyle: ProgressBarStyle;
  rank: number;
}

const meta: Meta<MostPlayedStoryArgs> = {
  title: "Laboratorio/Most Played Card",
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
  argTypes: {
    barStyle: {
      control: "inline-radio",
      options: ["thick", "meter"],
      description: "Estilo de barra de progreso: thick (h-3) o meter (h-6 con %)",
    },
    rank: {
      control: { type: "number", min: 1, max: 12 },
      description: "Posición en el ranking Top 12",
    },
  },
  args: {
    barStyle: "thick",
    rank: 1,
  },
};

export default meta;
type Story = StoryObj<MostPlayedStoryArgs>;

const maxSeconds = mockRankingStats[0].total_play_seconds;

export const Comparison: Story = {
  render: () => (
    <div className="space-y-6 max-w-4xl">
      <header className="border-b border-charcoal pb-3">
        <h2 className="font-display text-lg font-bold text-pure-white">
          Comparativa de barra de progreso — V1 (`thick h-3`) vs. V2 (`meter h-6`)
        </h2>
        <p className="font-mono text-xs text-muted-gray mt-1">
          Icono del juego arriba a la izquierda, posición con trofeo arriba a la derecha, tiempo protagonista y barra ampliada.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-amber">
            V1 · thick (h-3 + % al lado del tiempo)
          </span>
          <StructuredMostPlayedCard
            game={mockRankingStats[0]}
            rank={1}
            maxSeconds={maxSeconds}
            barStyle="thick"
          />
        </div>

        <div className="space-y-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-arcade-magenta">
            V2 · meter (h-6 con % integrado)
          </span>
          <StructuredMostPlayedCard
            game={mockRankingStats[1]}
            rank={2}
            maxSeconds={maxSeconds}
            barStyle="meter"
          />
        </div>
      </div>
    </div>
  ),
};

export const ThreeColumnGrid: Story = {
  render: ({ barStyle }) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 max-w-screen-2xl">
      {mockRankingStats.map((game, idx) => (
        <StructuredMostPlayedCard
          key={game.slug}
          game={game}
          rank={idx + 1}
          maxSeconds={maxSeconds}
          barStyle={barStyle}
        />
      ))}
    </div>
  ),
};

export const SingleStates: Story = {
  render: ({ barStyle }) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 max-w-screen-2xl">
      <StructuredMostPlayedCard
        game={mockRankingStats[0]}
        rank={1}
        maxSeconds={maxSeconds}
        barStyle={barStyle}
      />
      <StructuredMostPlayedCard
        game={mockRankingStats[1]}
        rank={2}
        maxSeconds={maxSeconds}
        barStyle={barStyle}
      />
      <StructuredMostPlayedCard
        game={mockRankingStats[2]}
        rank={3}
        maxSeconds={maxSeconds}
        barStyle={barStyle}
      />
      <StructuredMostPlayedCard
        game={mockRankingStats[4]}
        rank={6}
        maxSeconds={maxSeconds}
        barStyle={barStyle}
      />
    </div>
  ),
};
