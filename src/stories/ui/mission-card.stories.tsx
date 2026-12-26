import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MissionCard } from "@/components/missions/mission-card";
import { DAILY_MISSION_POOL, WEEKLY_MISSION_POOL } from "@/lib/missions";

const meta = {
  title: "UI/MissionCard",
  component: MissionCard,
  parameters: {
    layout: "padded",
    backgrounds: { default: "obsidian" },
  },
} satisfies Meta<typeof MissionCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  args: { mission: DAILY_MISSION_POOL[0] },
  render: () => (
    <div className="max-w-md space-y-3">
      <MissionCard mission={DAILY_MISSION_POOL[0]} progress={0} />
      <MissionCard mission={DAILY_MISSION_POOL[2]} progress={1} onClaim={() => {}} />
      <MissionCard mission={WEEKLY_MISSION_POOL[1]} progress={1} claimed />
    </div>
  ),
};
