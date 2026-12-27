import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ReplayCard } from "@/components/replays/replay-card";
import { mockReplays } from "@/stories/fixtures/arcade-mocks";

const meta: Meta<typeof ReplayCard> = {
  title: "Current Cards/ReplayCard",
  component: ReplayCard,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Tarjeta de récord/replay en producción (Home y Rankings). La cabecera muestra icono del juego, título, usuario con badge/clan y fecha de logro (sin fabricante/sistema), más avatar del jugador.",
      },
    },
  },
  args: {
    item: mockReplays[0],
    copied: false,
    onShare: () => {},
    onWatch: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof ReplayCard>;

export const Verified: Story = {
  render: (args) => (
    <div className="max-w-sm">
      <ReplayCard {...args} />
    </div>
  ),
};

export const Pending1CC: Story = {
  args: {
    item: mockReplays[2],
  },
  render: (args) => (
    <div className="max-w-sm">
      <ReplayCard {...args} />
    </div>
  ),
};

export const ReplaysGrid: Story = {
  render: () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 max-w-screen-2xl">
      {mockReplays.map((item) => (
        <ReplayCard
          key={item.id}
          item={item}
          copied={item.id === "rep-2"}
          onShare={() => {}}
          onWatch={() => {}}
        />
      ))}
    </div>
  ),
};
