import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ARCADE_RANKS } from "@/lib/arcade-profile";
import { ArcadeRankIcon } from "@/components/ui/arcade-rank-icon";

const meta: Meta<typeof ArcadeRankIcon> = {
  title: "UI Primitives/ArcadeRankIcon",
  component: ArcadeRankIcon,
  tags: ["autodocs"],
  args: {
    globalPoints: 900,
    size: 20,
  },
};

export default meta;
type Story = StoryObj<typeof ArcadeRankIcon>;

export const Default: Story = {};

export const AllRanks: Story = {
  render: () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border border-charcoal divide-x divide-y divide-charcoal bg-carbon max-w-5xl">
      {ARCADE_RANKS.map((rank) => (
        <div key={rank.title} className="p-4 flex flex-col items-center gap-2 bg-obsidian/70 text-center">
          <ArcadeRankIcon rank={rank} size={28} />
          <span className="font-display text-xs font-bold uppercase text-pure-white leading-tight">
            {rank.title}
          </span>
          <span className="font-mono text-[10px] text-muted-gray tabular-nums">
            {rank.minPoints.toLocaleString("en-US")}+ PTS
          </span>
        </div>
      ))}
    </div>
  ),
};
