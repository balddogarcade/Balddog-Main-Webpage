import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PostMatchSummaryModal } from "@/components/emulator/post-match-summary-modal";

const meta = {
  title: "Lab/PostMatchSummaryModal",
  component: PostMatchSummaryModal,
  parameters: {
    layout: "fullscreen",
    backgrounds: { default: "obsidian" },
  },
} satisfies Meta<typeof PostMatchSummaryModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NewPersonalBest: Story = {
  args: {
    locale: "es",
    data: {
      gameSlug: "mslug",
      gameTitle: "Metal Slug: Super Vehicle-001",
      finalScore: 284500,
      previousBest: 241000,
      previousRank: 9,
      newRank: 4,
      apEarned: 40,
      is1ccQualified: true,
      closestRival: { username: "neogeo_king", score: 292100, rank: 3 },
      topReplayId: "top-mslug-1",
    },
    onPlayAgain: () => {},
    onShare: () => {},
    onCopyLink: () => {},
    onClose: () => {},
  },
};
