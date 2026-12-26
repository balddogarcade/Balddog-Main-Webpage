import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { HeadToHeadRivalryCard } from "./head-to-head-rivalry-card";

const meta: Meta<typeof HeadToHeadRivalryCard> = {
  title: "Profile/HeadToHeadRivalryCard",
  component: HeadToHeadRivalryCard,
  parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<typeof HeadToHeadRivalryCard>;

export const Default: Story = {
  args: {
    rivalUsername: "kof_master",
    locale: "es",
    summary: {
      commonGamesCount: 3,
      myWins: 2,
      theirWins: 1,
      ties: 0,
      matchups: [
        { game_slug: "mslug", game_title: "Metal Slug", my_score: 480000, their_score: 410000, diff: 70000, winner: "me" },
        { game_slug: "kof98", game_title: "KOF '98", my_score: 120000, their_score: 260000, diff: -140000, winner: "them" },
        { game_slug: "sf2", game_title: "Street Fighter II", my_score: 95000, their_score: 82000, diff: 13000, winner: "me" },
      ],
      biggestGap: { game_slug: "kof98", game_title: "KOF '98", my_score: 120000, their_score: 260000, diff: -140000, winner: "them" },
    },
  },
};
