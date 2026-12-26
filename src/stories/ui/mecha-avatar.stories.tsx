import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MechaAvatar } from "@/components/clans/mecha-avatar";

const meta = {
  title: "UI/MechaAvatar",
  component: MechaAvatar,
  parameters: {
    layout: "centered",
    backgrounds: { default: "obsidian" },
  },
} satisfies Meta<typeof MechaAvatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllChassisTiers: Story = {
  args: { seed: "balddog-prime" },
  render: () => (
    <div className="flex flex-wrap items-end gap-5">
      {[
        { seed: "proto-01", power: 0 },
        { seed: "street-02", power: 5500 },
        { seed: "overclock-03", power: 22000 },
        { seed: "titan-04", power: 55000 },
        { seed: "supreme-05", power: 180000 },
      ].map((m) => (
        <MechaAvatar
          key={m.seed}
          seed={m.seed}
          accumulatedPower={m.power}
          size={72}
          showTierBadge
        />
      ))}
    </div>
  ),
};
