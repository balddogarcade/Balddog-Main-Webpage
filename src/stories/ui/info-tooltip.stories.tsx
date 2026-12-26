import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { InfoTooltip } from "@/components/ui/info-tooltip";

const meta = {
  title: "UI/InfoTooltip",
  component: InfoTooltip,
  parameters: {
    layout: "centered",
    backgrounds: { default: "obsidian" },
  },
  tags: ["autodocs"],
} satisfies Meta<typeof InfoTooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ArcadePointsExplanation: Story = {
  args: {
    title: "Arcade Points (AP)",
    content:
      "Saldo trazable y permanente separado de tus global_points. Se gana en 1CC, misiones, rachas y GOTW; nunca baja tu rango al quemarlo.",
    side: "top",
    ariaLabel: "Qué son los Arcade Points",
  },
};

export const BountyBurnFee: Story = {
  args: {
    title: "Comisión deflacionaria (5%)",
    content:
      "Al liquidarse un bounty, el ganador recibe el 95% del pozo y el 5% restante se quema en BURN_BOUNTY_FEE.",
    side: "bottom",
    ariaLabel: "Información sobre comisión de bounty",
  },
};

export const InlineWithLabel: Story = {
  args: {
    content: "Necesitas jugar 1 partida válida (>= 2 min) o un 1CC en la semana ISO.",
    side: "right",
  },
  render: (args) => (
    <div className="flex items-center gap-2 font-mono text-xs uppercase text-pure-white bg-carbon border border-charcoal px-3 py-2">
      <span>Racha semanal: 6s</span>
      <InfoTooltip {...args} title="Racha Semanal" />
    </div>
  ),
};
