import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BountyCard } from "@/components/bounties/bounty-card";

const meta = {
  title: "UI/BountyCard",
  component: BountyCard,
  parameters: {
    layout: "padded",
    backgrounds: { default: "obsidian" },
  },
} satisfies Meta<typeof BountyCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  args: {
    gameTitle: "Metal Slug X",
    bountyType: "dethrone_rank1",
    totalPotAp: 400,
    contributorsCount: 4,
    expiresLabel: "6d",
  },
  render: () => (
    <div className="max-w-md space-y-3">
      <BountyCard
        gameTitle="Metal Slug X"
        bountyType="dethrone_rank1"
        totalPotAp={400}
        contributorsCount={4}
        expiresLabel="6d"
        onFund={() => {}}
      />
      <BountyCard
        gameTitle="DoDonPachi"
        bountyType="target_score"
        targetScore={5000000}
        totalPotAp={250}
        contributorsCount={2}
        expiresLabel="Closed"
        status="settled"
        winnerUsername="shmup_master"
      />
    </div>
  ),
};
