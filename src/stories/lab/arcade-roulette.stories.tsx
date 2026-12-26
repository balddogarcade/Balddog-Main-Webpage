import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ArcadeRouletteModal } from "@/components/games/arcade-roulette-modal";

const meta = {
  title: "Lab/ArcadeRouletteModal",
  component: ArcadeRouletteModal,
  parameters: {
    layout: "fullscreen",
    backgrounds: { default: "obsidian" },
  },
} satisfies Meta<typeof ArcadeRouletteModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    locale: "es",
    games: [
      { id: "1", slug: "mslug", title: "Metal Slug", system: "NEOGEO", genre: "Run and Gun", has_leaderboard: true },
      { id: "2", slug: "ddonpach", title: "DoDonPachi", system: "PGM", genre: "Shooter", has_leaderboard: true },
      { id: "3", slug: "sf2", title: "Street Fighter II", system: "CPS1", genre: "Fighting", has_leaderboard: false },
    ],
    onClose: () => {},
  },
};
