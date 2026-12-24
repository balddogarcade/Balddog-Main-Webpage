import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { GameCard } from "@/components/games/game-card";
import { mockGames } from "@/stories/fixtures/arcade-mocks";

const meta: Meta<typeof GameCard> = {
  title: "Current Cards/GameCard (Catálogo)",
  component: GameCard,
  tags: ["autodocs"],
  args: {
    game: mockGames[0],
  },
};

export default meta;
type Story = StoryObj<typeof GameCard>;

export const Single: Story = {
  render: (args) => (
    <div className="max-w-[440px]">
      <GameCard {...args} />
    </div>
  ),
};

export const NoCoverFallback: Story = {
  args: {
    game: mockGames[mockGames.length - 1],
  },
  render: (args) => (
    <div className="max-w-[440px]">
      <GameCard {...args} />
    </div>
  ),
};

export const CatalogGrid: Story = {
  render: () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-screen-2xl">
      {mockGames.map((game) => (
        <GameCard key={game.id} game={game} />
      ))}
    </div>
  ),
};
