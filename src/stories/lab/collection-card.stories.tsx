import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Pencil, Trash2 } from "lucide-react";

interface CollectionCardPreviewProps {
  title: string;
  description: string;
  gameCount: number;
  kind: "official" | "community" | "owned";
}

function CollectionCardPreview({
  title,
  description,
  gameCount,
  kind,
}: CollectionCardPreviewProps) {
  return (
    <div className="w-[340px] bg-carbon border border-charcoal p-5 space-y-3 text-pure-white">
      <div className="flex items-center justify-between gap-2">
        <span className="px-2 py-0.5 bg-obsidian border border-charcoal font-mono text-[10px] text-silver-gray tabular-nums">
          {gameCount} juegos
        </span>
        <span className="px-2 py-0.5 bg-obsidian border border-charcoal font-mono text-[10px] uppercase tracking-wider text-arcade-cyan">
          {kind === "official" ? "Oficial" : "Comunidad"}
        </span>
      </div>
      <h3 className="font-display text-base font-bold">{title}</h3>
      <p className="text-xs text-silver-gray leading-relaxed">{description}</p>
      {kind === "owned" && (
        <div className="pt-2 border-t border-charcoal flex items-center justify-end gap-2">
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-obsidian border border-charcoal font-mono text-[10px] uppercase text-silver-gray">
            <Pencil className="h-3 w-3" /> Editar
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-obsidian border border-charcoal font-mono text-[10px] uppercase text-muted-gray">
            <Trash2 className="h-3 w-3" /> Eliminar
          </span>
        </div>
      )}
    </div>
  );
}

const meta: Meta<typeof CollectionCardPreview> = {
  title: "Lab/CollectionCard",
  component: CollectionCardPreview,
  parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<typeof CollectionCardPreview>;

export const Official: Story = {
  args: {
    title: "1CC para Empezar",
    description: "Títulos clásicos ideales para lograr tu primer One Credit Clear.",
    gameCount: 12,
    kind: "official",
  },
};

export const UserOwned: Story = {
  args: {
    title: "Mis Shmups Favoritos",
    description: "Selección personal de matamarcianos para practicar 1CC.",
    gameCount: 5,
    kind: "owned",
  },
};
