import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CosmeticCard } from "@/components/profile/profile-cosmetics";

const meta = {
  title: "UI/ProfileCosmetics",
  component: CosmeticCard,
  parameters: {
    layout: "padded",
    backgrounds: { default: "obsidian" },
  },
} satisfies Meta<typeof CosmeticCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Catalog: Story = {
  args: {
    item: {
      id: "frame-crt",
      slot: "avatar_frame",
      labelEs: "Marco Fósforo CRT",
      labelEn: "CRT Phosphor Frame",
      unlockType: "burn_ap",
      apCost: 120,
    },
  },
  render: () => (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl">
      <CosmeticCard
        item={{
          id: "frame-gold",
          slot: "avatar_frame",
          labelEs: "Marco Oro Arcade",
          labelEn: "Arcade Gold Frame",
          unlockType: "milestone",
          apCost: 0,
          unlocked: true,
          equipped: true,
        }}
      />
      <CosmeticCard
        item={{
          id: "title-bounty",
          slot: "profile_title",
          labelEs: "Cazarrecompensas",
          labelEn: "Bounty Hunter",
          unlockType: "burn_ap",
          apCost: 100,
          unlocked: true,
        }}
      />
      <CosmeticCard
        item={{
          id: "theme-amber",
          slot: "profile_theme",
          labelEs: "Tema NeoGeo Ámbar",
          labelEn: "NeoGeo Amber Theme",
          unlockType: "burn_ap",
          apCost: 200,
        }}
      />
    </div>
  ),
};
