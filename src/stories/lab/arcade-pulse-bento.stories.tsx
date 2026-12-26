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
      { id: "1", title: "Metal Slug", username: "cjbaezilla", clanTag: "BDOG", score: "284,500", href: "/es/games/mslug/" },
      { id: "2", title: "DoDonPachi", username: "shmup_pro", score: "5,420,100", href: "/es/games/ddonpach/" },
    ],
    hotBounties: [
      { id: "b1", title: "Metal Slug X", potAp: 400, href: "/es/bounties/" },
      { id: "b2", title: "KOF '98", potAp: 250, href: "/es/bounties/" },
    ],
    recentMedals: [
      { id: "m1", label: "GOTW Oro", username: "cjbaezilla" },
      { id: "m2", label: "Bounty 250 AP", username: "shmup_pro" },
    ],
    recentPlays: [
      { id: "p1", title: "Metal Slug", slug: "mslug", username: "cjbaezilla", durationLabel: "14m" },
      { id: "p2", title: "KOF '98", slug: "kof98", username: "pixel_dog", durationLabel: "8m" },
    ],
    recentDownloads: [
      { slug: "mslug", title: "Metal Slug", system: "NEOGEO", downloadCount: 124 },
      { slug: "sf2", title: "Street Fighter II", system: "CPS1", downloadCount: 98 },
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
