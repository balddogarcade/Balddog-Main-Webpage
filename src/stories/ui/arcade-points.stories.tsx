import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ArcadePointsBadge, LedgerRow } from "@/components/ui/arcade-points";

const meta = {
  title: "UI/ArcadePoints",
  component: ArcadePointsBadge,
  parameters: {
    layout: "padded",
    backgrounds: { default: "obsidian" },
  },
} satisfies Meta<typeof ArcadePointsBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Badge: Story = {
  args: {
    balance: 1450,
    locale: "es",
    showTooltip: true,
  },
};

export const LedgerHistoryExamples: Story = {
  args: {
    balance: 485,
  },
  render: () => (
    <div className="max-w-xl space-y-2">
      <LedgerRow
        item={{
          id: "1",
          tx_group_id: "a1b2c3d4-0000-0000-0000-000000000001",
          entry_type: "mint_1cc",
          delta: 100,
          balance_after: 585,
          source_type: "high_score",
          source_id: "mslug-1",
          metadata: {},
          created_at: "2026-12-26T10:00:00Z",
        }}
      />
      <LedgerRow
        item={{
          id: "2",
          tx_group_id: "b2c3d4e5-0000-0000-0000-000000000002",
          entry_type: "bounty_lock",
          delta: -50,
          balance_after: 535,
          source_type: "bounty",
          source_id: "bnty-1",
          metadata: {},
          created_at: "2026-12-26T10:15:00Z",
        }}
      />
      <LedgerRow
        item={{
          id: "3",
          tx_group_id: "c3d4e5f6-0000-0000-0000-000000000003",
          entry_type: "clan_create",
          delta: -100,
          balance_after: 435,
          source_type: "clan",
          source_id: "clan-1",
          metadata: {},
          created_at: "2026-12-26T10:30:00Z",
        }}
      />
    </div>
  ),
};
