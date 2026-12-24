import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const meta: Meta<typeof Card> = {
  title: "UI Primitives/Card",
  component: Card,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof Card>;

export const Default: Story = {
  render: () => (
    <div className="max-w-md">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <Badge variant="mono">NEOGEO</Badge>
            <Badge variant="arcade">1CC</Badge>
          </div>
          <CardTitle className="mt-2">Metal Slug X</CardTitle>
          <CardDescription>
            Acción arcade pura en cooperativo con rollback netplay y récords verificados por RAM.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between text-xs font-mono text-silver-gray border border-charcoal bg-obsidian px-3 py-2">
            <span>JUGADORES: 2P CO-OP</span>
            <span>28 MB</span>
          </div>
        </CardContent>
        <CardFooter className="pt-4 justify-between gap-2">
          <Button variant="outline" size="sm">
            Detalles
          </Button>
          <Button variant="arcade" size="sm">
            Jugar ahora
          </Button>
        </CardFooter>
      </Card>
    </div>
  ),
};
