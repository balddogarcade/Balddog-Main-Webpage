import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ArcadeRankProgress } from "@/components/ui/arcade-rank-progress";

const meta: Meta<typeof ArcadeRankProgress> = {
  title: "UI Primitives/ArcadeRankProgress",
  component: ArcadeRankProgress,
  tags: ["autodocs"],
  args: {
    globalPoints: 720,
  },
  argTypes: {
    globalPoints: {
      control: { type: "range", min: 0, max: 3000, step: 10 },
    },
  },
};

export default meta;
type Story = StoryObj<typeof ArcadeRankProgress>;

export const Default: Story = {
  render: (args) => (
    <div className="max-w-sm border border-charcoal">
      <ArcadeRankProgress {...args} />
    </div>
  ),
};

export const AllTiers: Story = {
  render: () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl">
      {[0, 95, 300, 720, 1280, 1850, 2640].map((pts) => (
        <div key={pts} className="border border-charcoal">
          <ArcadeRankProgress globalPoints={pts} />
        </div>
      ))}
    </div>
  ),
};
