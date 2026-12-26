import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Difficulty1ccBadge } from "@/components/games/difficulty-1cc-badge";

const meta = {
  title: "UI/Difficulty1ccBadge",
  component: Difficulty1ccBadge,
  parameters: {
    layout: "centered",
    backgrounds: { default: "obsidian" },
  },
} satisfies Meta<typeof Difficulty1ccBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllLevels: Story = {
  args: { score: 3.5 },
  render: () => (
    <div className="flex flex-wrap gap-3">
      {[1.5, 2.4, 3.4, 4.2, 4.9].map((s) => (
        <Difficulty1ccBadge key={s} score={s} locale="es" />
      ))}
    </div>
  ),
};
