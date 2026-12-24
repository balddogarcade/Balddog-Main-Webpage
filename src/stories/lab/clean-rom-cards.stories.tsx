import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { GameCard } from "@/components/games/game-card";
import { mockGames } from "@/stories/fixtures/arcade-mocks";
import { CleanPosterCard, CuratedArcadeCard } from "./clean-rom-cards";

interface CleanCardStoryArgs {
  useHdFlyer: boolean;
  showPlayersInsteadOfYear: boolean;
}

const meta: Meta<CleanCardStoryArgs> = {
  title: "Laboratorio/Clean ROM Cards",
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
  argTypes: {
    useHdFlyer: {
      control: "boolean",
      description: "Comparar covers/ (por defecto, arte limpio) vs flyer.webp (folletos)",
    },
    showPlayersInsteadOfYear: {
      control: "boolean",
      description: "Alternar entre AÑO (ej. 1994) y JUGADORES (ej. 3P)",
    },
  },
  args: {
    useHdFlyer: false,
    showPlayersInsteadOfYear: false,
  },
};

export default meta;
type Story = StoryObj<CleanCardStoryArgs>;

const stressSlugs = ["btoads", "aliens", "aerofgt", "aburner2", "altbeast", "no-cover-demo"];
const stressGames = stressSlugs
  .map((slug) => mockGames.find((g) => g.slug === slug))
  .filter((g): g is NonNullable<typeof g> => Boolean(g));

export const StressTestGrid: Story = {
  render: ({ useHdFlyer, showPlayersInsteadOfYear }) => (
    <div className="space-y-12 max-w-screen-2xl">
      <header className="border-b border-white/[0.08] pb-4 space-y-1">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-white/95">
          Prueba de Estrés con Assets Reales (Pulida tras /browser)
        </h1>
        <p className="font-mono text-xs text-white/50">
          Usa <code className="text-arcade-amber">showPlayersInsteadOfYear</code> para comparar{" "}
          <span className="text-white/80">SISTEMA · AÑO</span> vs{" "}
          <span className="text-white/80">SISTEMA · JUGADORES</span>.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-arcade-amber">
          Arquetipo 1 · CleanPosterCard (Ganador /browser — Full-bleed limpio)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {stressGames.map((game) => (
            <CleanPosterCard
              key={game.id}
              game={game}
              useHdFlyer={useHdFlyer}
              showPlayersInsteadOfYear={showPlayersInsteadOfYear}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-arcade-magenta">
          Arquetipo 2 · CuratedArcadeCard (Icono pixel solo en sm+)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {stressGames.map((game) => (
            <CuratedArcadeCard
              key={game.id}
              game={game}
              useHdFlyer={useHdFlyer}
              showPlayersInsteadOfYear={showPlayersInsteadOfYear}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3 pt-4 border-t border-white/[0.08]">
        <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-white/45">
          Referencia Actual · GameCard (Producción)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {stressGames.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </section>
    </div>
  ),
};

export const CleanPosterGrid: Story = {
  render: ({ useHdFlyer }) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 max-w-screen-2xl">
      {mockGames.map((game) => (
        <CleanPosterCard key={game.id} game={game} useHdFlyer={useHdFlyer} />
      ))}
    </div>
  ),
};

export const CuratedArcadeGrid: Story = {
  render: ({ useHdFlyer }) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 max-w-screen-2xl">
      {mockGames.map((game) => (
        <CuratedArcadeCard key={game.id} game={game} useHdFlyer={useHdFlyer} />
      ))}
    </div>
  ),
};
