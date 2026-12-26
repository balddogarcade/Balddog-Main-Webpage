import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ArcadePulseBento } from "@/components/pulse/arcade-pulse-bento";

const meta = {
  title: "Lab/ArcadePulseBento",
  component: ArcadePulseBento,
  parameters: {
    layout: "padded",
    backgrounds: { default: "obsidian" },
  },
} satisfies Meta<typeof ArcadePulseBento>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Populated: Story = {
  args: {
    locale: "es",
    liveCount: 4,
    recent1cc: [
      { id: "1", title: "Metal Slug", username: "cjbaezilla", score: "284,500", href: "/es/games/mslug/" },
      { id: "2", title: "DoDonPachi", username: "shmup_pro", score: "5,420,100", href: "/es/games/ddonpach/" },
    ],
    hotBounties: [
      { id: "b1", title: "Metal Slug X", potAp: 400, href: "/es/rankings/?tab=bounties" },
      { id: "b2", title: "KOF '98", potAp: 250, href: "/es/rankings/?tab=bounties" },
    ],
    recentMedals: [
      { id: "m1", label: "TITÁN ⚡", username: "cjbaezilla" },
      { id: "m2", label: "GOTW Oro", username: "shmup_pro" },
    ],
    newGames: [
      { slug: "garou", title: "Garou: MotW", system: "NEOGEO" },
      { slug: "progear", title: "Progear", system: "CPS2" },
    ],
    newPlayers: [
      { username: "pixel_dog", tag: "BDOG" },
      { username: "arcade_fan" },
    ],
  },
};
