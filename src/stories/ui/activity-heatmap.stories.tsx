import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { buildActivityHeatmapData } from "@/lib/activity-heatmap";
import { ActivityHeatmap } from "@/components/ui/activity-heatmap";

const FIXED_NOW = new Date("2026-12-25T15:00:00Z");

function daysAgo(days: number, count = 1): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const d = new Date(FIXED_NOW.getTime() - days * 86_400_000);
    d.setUTCHours(10 + i, 0, 0, 0);
    out.push(d.toISOString());
  }
  return out;
}

const activeData = buildActivityHeatmapData({
  weeks: 12,
  now: FIXED_NOW,
  timestamps: [
    ...daysAgo(0, 5),
    ...daysAgo(1, 3),
    ...daysAgo(2, 2),
    ...daysAgo(3, 1),
    ...daysAgo(4, 4),
    ...daysAgo(7, 2),
    ...daysAgo(8, 3),
    ...daysAgo(12, 1),
    ...daysAgo(15, 5),
    ...daysAgo(16, 2),
    ...daysAgo(21, 1),
    ...daysAgo(22, 2),
    ...daysAgo(23, 3),
    ...daysAgo(24, 1),
    ...daysAgo(25, 2),
    ...daysAgo(26, 1),
    ...daysAgo(33, 4),
    ...daysAgo(40, 2),
    ...daysAgo(48, 1),
    ...daysAgo(55, 3),
    ...daysAgo(62, 2),
    ...daysAgo(70, 1),
  ],
});

const sparseData = buildActivityHeatmapData({
  weeks: 12,
  now: FIXED_NOW,
  timestamps: [...daysAgo(2, 1), ...daysAgo(11, 2), ...daysAgo(34, 1)],
});

const emptyData = buildActivityHeatmapData({
  weeks: 12,
  now: FIXED_NOW,
  timestamps: [],
});

const meta: Meta<typeof ActivityHeatmap> = {
  title: "UI Primitives/ActivityHeatmap",
  component: ActivityHeatmap,
  tags: ["autodocs"],
  args: {
    data: activeData,
  },
};

export default meta;
type Story = StoryObj<typeof ActivityHeatmap>;

export const Active: Story = {
  render: (args) => (
    <div className="max-w-sm border border-charcoal">
      <ActivityHeatmap {...args} />
    </div>
  ),
};

export const AllStates: Story = {
  render: () => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl">
      <div className="border border-charcoal">
        <ActivityHeatmap data={activeData} />
      </div>
      <div className="border border-charcoal">
        <ActivityHeatmap data={sparseData} />
      </div>
      <div className="border border-charcoal">
        <ActivityHeatmap data={emptyData} />
      </div>
    </div>
  ),
};
