import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { ArcadeBadge } from "@/lib/arcade-profile";
import { ArcadeBadgeMedal } from "@/components/ui/arcade-badge-medal";

const SAMPLE_BADGES: ArcadeBadge[] = [
  { id: "king", title: "REY DEL ARCADE", subtitle: "2 × #1" },
  { id: "podium", title: "PODIO", subtitle: "4 × Top 3" },
  { id: "1cc_master", title: "1CC MASTER", subtitle: "6 juegos" },
  { id: "verified_replay", title: "REPLAY VERIFICADO", subtitle: "4 auditados" },
  { id: "veteran", title: "VETERANO", subtitle: "260h", tier: "ORO" },
  { id: "veteran", title: "VETERANO", subtitle: "124h", tier: "PLATA" },
  { id: "netplay", title: "ANFITRIÓN NETPLAY", subtitle: "32 salas", tier: "BRONCE" },
];

const meta: Meta<typeof ArcadeBadgeMedal> = {
  title: "UI Primitives/ArcadeBadgeMedal",
  component: ArcadeBadgeMedal,
  tags: ["autodocs"],
  args: {
    badge: SAMPLE_BADGES[0],
    size: "md",
    showLabel: true,
  },
};

export default meta;
type Story = StoryObj<typeof ArcadeBadgeMedal>;

export const Default: Story = {};

export const AllMedals: Story = {
  render: () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border border-charcoal divide-x divide-y divide-charcoal bg-carbon max-w-4xl">
      {SAMPLE_BADGES.map((badge, idx) => (
        <div key={`${badge.id}-${idx}`} className="p-3 bg-obsidian/70">
          <ArcadeBadgeMedal badge={badge} size="md" />
        </div>
      ))}
    </div>
  ),
};

export const IconOnlySizes: Story = {
  render: () => (
    <div className="flex items-center gap-4 border border-charcoal bg-obsidian p-4 w-fit">
      <ArcadeBadgeMedal badge={SAMPLE_BADGES[0]} size="sm" showLabel={false} />
      <ArcadeBadgeMedal badge={SAMPLE_BADGES[3]} size="md" showLabel={false} />
      <ArcadeBadgeMedal badge={SAMPLE_BADGES[4]} size="lg" showLabel={false} />
      <ArcadeBadgeMedal badge={SAMPLE_BADGES[5]} size="lg" showLabel={false} />
      <ArcadeBadgeMedal badge={SAMPLE_BADGES[6]} size="lg" showLabel={false} />
    </div>
  ),
};
