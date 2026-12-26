import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StreakBadge } from "@/components/ui/streak-badge";

const meta = {
  title: "UI/StreakBadge",
  component: StreakBadge,
  parameters: {
    layout: "centered",
    backgrounds: { default: "obsidian" },
  },
  tags: ["autodocs"],
} satisfies Meta<typeof StreakBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ProtectedWithShields: Story = {
  args: {
    currentWeeks: 12,
    freezeTokens: 2,
    isSafeThisWeek: true,
    locale: "es",
  },
};

export const AtRisk: Story = {
  args: {
    currentWeeks: 4,
    freezeTokens: 0,
    isSafeThisWeek: false,
    locale: "es",
  },
};
