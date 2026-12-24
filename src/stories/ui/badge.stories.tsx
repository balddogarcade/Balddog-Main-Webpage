import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ShieldCheck, Film } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const meta: Meta<typeof Badge> = {
  title: "UI Primitives/Badge",
  component: Badge,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "outline", "secondary", "arcade", "mono"],
    },
  },
  args: {
    children: "NEOGEO",
    variant: "mono",
  },
};

export default meta;
type Story = StoryObj<typeof Badge>;

export const Default: Story = {
  args: { variant: "default", children: "NUEVO" },
};

export const Arcade: Story = {
  args: { variant: "arcade", children: "1CC VERIFICADO" },
};

export const Mono: Story = {
  args: { variant: "mono", children: "CPS2" },
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Badge variant="default">DEFAULT</Badge>
      <Badge variant="arcade">
        <ShieldCheck className="h-3 w-3 mr-1" />
        ARCADE
      </Badge>
      <Badge variant="mono">NEOGEO</Badge>
      <Badge variant="mono">
        <Film className="h-3 w-3 mr-1 text-arcade-magenta" />
        REPLAYS
      </Badge>
      <Badge variant="outline">Outline</Badge>
      <Badge variant="secondary">Secondary</Badge>
    </div>
  ),
};
