import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Play, Download, Share2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const meta: Meta<typeof Button> = {
  title: "UI Primitives/Button",
  component: Button,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "secondary", "outline", "ghost", "arcade"],
    },
    size: {
      control: "select",
      options: ["sm", "default", "lg", "icon"],
    },
    disabled: { control: "boolean" },
  },
  args: {
    children: "Jugar ahora",
    variant: "default",
    size: "default",
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Default: Story = {};

export const Arcade: Story = {
  args: {
    variant: "arcade",
    children: (
      <>
        <Play className="h-4 w-4 mr-2 fill-current" />
        Jugar ahora
      </>
    ),
  },
};

export const Secondary: Story = {
  args: {
    variant: "secondary",
    children: (
      <>
        Ver catálogo
        <ArrowRight className="h-4 w-4 ml-2" />
      </>
    ),
  },
};

export const Outline: Story = {
  args: {
    variant: "outline",
    children: (
      <>
        <Download className="h-4 w-4 mr-2" />
        Descargar ROM
      </>
    ),
  },
};

export const Ghost: Story = {
  args: {
    variant: "ghost",
    children: "Cancelar",
  },
};

export const AllVariants: Story = {
  render: () => (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="default">Default</Button>
        <Button variant="arcade">
          <Play className="h-4 w-4 mr-2 fill-current" />
          Arcade
        </Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="default" disabled>
          Disabled
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="arcade">
          Small
        </Button>
        <Button size="default" variant="arcade">
          Default
        </Button>
        <Button size="lg" variant="arcade">
          Large
        </Button>
        <Button size="icon" variant="outline" aria-label="Compartir">
          <Share2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  ),
};
