import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { GotwBanner } from "@/components/gotw/gotw-banner";

const meta = {
  title: "Lab/GotwBanner",
  component: GotwBanner,
  parameters: {
    layout: "padded",
    backgrounds: { default: "obsidian" },
  },
} satisfies Meta<typeof GotwBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ActiveWeek: Story = {
  args: {
    isoWeek: "2026-W52",
    gameSlug: "mslug",
    gameTitle: "Metal Slug: Super Vehicle-001",
    leaderUsername: "cjbaezilla",
    endsAtIso: new Date(Date.now() + 36 * 3600 * 1000).toISOString(),
    locale: "es",
  },
};
