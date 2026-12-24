import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ReplayCard } from "@/components/replays/replay-card";
import { mockReplays } from "@/stories/fixtures/arcade-mocks";

const meta: Meta<typeof ReplayCard> = {
  title: "Current Cards/ReplayCard",
  component: ReplayCard,
  tags: ["autodocs"],
  args: {
    item: mockReplays[0],
    copied: false,
    onShare: () => {},
    onWatch: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof ReplayCard>;

export const Verified: Story = {
  render: (args) => (
    <div className="w-[240px]">
      <ReplayCard {...args} />
    </div>
  ),
};

export const Pending1CC: Story = {
  args: {
    item: mockReplays[2],
  },
  render: (args) => (
    <div className="w-[240px]">
      <ReplayCard {...args} />
    </div>
  ),
};

export const ReplaysGrid: Story = {
  render: () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 max-w-screen-2xl">
      {mockReplays.map((item) => (
        <ReplayCard
          key={item.id}
          item={item}
          copied={item.id === "rep-2"}
          onShare={() => {}}
          onWatch={() => {}}
        />
      ))}
    </div>
  ),
};
