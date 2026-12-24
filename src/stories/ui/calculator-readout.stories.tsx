import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Coins, Download, Clock } from "lucide-react";
import { CalculatorReadout } from "@/components/ui/calculator-readout";

const meta: Meta<typeof CalculatorReadout> = {
  title: "UI Primitives/CalculatorReadout",
  component: CalculatorReadout,
  tags: ["autodocs"],
  args: {
    value: 1489500,
    ariaLabel: "Puntaje: 1.489.500",
    icon: <Coins className="h-4 w-4 shrink-0 text-arcade-amber" aria-hidden="true" />,
  },
};

export default meta;
type Story = StoryObj<typeof CalculatorReadout>;

export const Score: Story = {
  render: (args) => (
    <div className="w-44">
      <CalculatorReadout {...args} />
    </div>
  ),
};

export const ResponsiveWidths: Story = {
  render: () => (
    <div className="space-y-4">
      <div className="w-32">
        <CalculatorReadout
          value={420}
          icon={<Download className="h-4 w-4 shrink-0 text-arcade-amber" aria-hidden="true" />}
          ariaLabel="Descargas: 420"
        />
      </div>
      <div className="w-40">
        <CalculatorReadout
          value={1489500}
          icon={<Coins className="h-4 w-4 shrink-0 text-arcade-amber" aria-hidden="true" />}
          ariaLabel="Puntaje: 1.489.500"
        />
      </div>
      <div className="w-36">
        <CalculatorReadout
          value={999999999}
          icon={<Coins className="h-4 w-4 shrink-0 text-arcade-magenta" aria-hidden="true" />}
          valueClassName="text-arcade-magenta"
          ariaLabel="Puntaje máximo: 999.999.999"
        />
      </div>
      <div className="w-40">
        <CalculatorReadout
          value="95h 15m"
          icon={<Clock className="h-4 w-4 shrink-0 text-arcade-amber" aria-hidden="true" />}
          ariaLabel="Tiempo jugado: 95h 15m"
        />
      </div>
    </div>
  ),
};
