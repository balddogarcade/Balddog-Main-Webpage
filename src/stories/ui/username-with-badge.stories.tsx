import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";

const meta: Meta<typeof UsernameWithBadge> = {
  title: "UI Primitives/UsernameWithBadge",
  component: UsernameWithBadge,
  tags: ["autodocs"],
  args: {
    username: "cjbaezilla",
    isSupporter: true,
    globalPoints: 18400,
    interactiveCrown: true,
  },
};

export default meta;
type Story = StoryObj<typeof UsernameWithBadge>;

export const Default: Story = {};

export const AllStates: Story = {
  render: () => (
    <div className="flex flex-col gap-3 font-mono text-sm">
      <div className="border border-charcoal bg-carbon px-3 py-2 w-fit">
        <UsernameWithBadge username="rookie_player" />
      </div>
      <div className="border border-charcoal bg-carbon px-3 py-2 w-fit">
        <UsernameWithBadge username="perro_calvo" isSupporter />
      </div>
      <div className="border border-charcoal bg-carbon px-3 py-2 w-fit">
        <UsernameWithBadge username="arcade_ninja" globalPoints={9200} />
      </div>
      <div className="border border-charcoal bg-carbon px-3 py-2 w-fit">
        <UsernameWithBadge username="cjbaezilla" isSupporter globalPoints={18400} />
      </div>
    </div>
  ),
};
