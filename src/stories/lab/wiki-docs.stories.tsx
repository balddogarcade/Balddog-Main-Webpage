import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { WikiDocsShell } from "@/components/wiki/wiki-docs-shell";
import { WikiMarkdownRenderer } from "@/components/wiki/wiki-markdown-renderer";
import { parseMarkdownBlocks } from "@/lib/wiki-markdown";

const sampleMd = `## Resumen general
Los **Arcade Points (AP)** son la moneda trazable de la plataforma. Se separan de tus \`global_points\` para que nunca pierdas rango al quemar puntos.

> [!IMPORTANT]
> Todos los usuarios comienzan en \`0 AP\` y el saldo **nunca expira**.

### Cómo se ganan
- Récords 1CC verificados (\`25\` a \`100 AP\`).
- Misiones diarias y semanales.
- Juego de la Semana (GOTW).

## Tabla de quemas
| Acción | Coste AP | Destino |
| --- | --- | --- |
| Fundar Clan | 100 AP | \`burn_clan\` |
| Cambiar TAG | 75 AP | \`burn_clan\` |
| Comprar Escudo | 80 AP | \`burn_streak_freeze\` |

> [!TIP]
> Personalizar el robot \`voxel-bot\` de tu clan es siempre gratis.
`;

const parsed = parseMarkdownBlocks(sampleMd);

const meta = {
  title: "Lab/WikiDocsShell",
  component: WikiDocsShell,
  parameters: {
    layout: "padded",
    backgrounds: { default: "obsidian" },
  },
} satisfies Meta<typeof WikiDocsShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ThreeColumnDocs: Story = {
  args: {
    locale: "es",
    activeSlug: "arcade-points",
    articleMeta: {
      id: "arcade-points",
      slug: "arcade-points",
      category: "user-guides",
      order: 1,
      title: "Arcade Points (AP): Economía y Trazabilidad",
      summary: "Guía completa sobre emisión, quemas, escrow y futura redención on-chain.",
      readTime: "4 min",
      updatedAt: "2026-12-26",
    },
    categories: [
      { id: "user-guides", label: "Guías de Usuario", description: "Empezar y competir" },
      { id: "arcade-guides", label: "Guías Arcade", description: "1CC y sistemas" },
    ],
    navItems: [
      {
        id: "primeros-pasos",
        slug: "primeros-pasos",
        category: "user-guides",
        order: 1,
        title: "Primeros pasos",
        summary: "Inicio rápido",
        readTime: "3 min",
        updatedAt: "2026-12-26",
      },
      {
        id: "arcade-points",
        slug: "arcade-points",
        category: "user-guides",
        order: 2,
        title: "Arcade Points (AP)",
        summary: "Moneda trazable",
        readTime: "4 min",
        updatedAt: "2026-12-26",
      },
      {
        id: "que-es-1cc",
        slug: "que-es-1cc-arcade-verificar-records",
        category: "arcade-guides",
        order: 1,
        title: "¿Qué es un 1CC?",
        summary: "Un crédito",
        readTime: "5 min",
        updatedAt: "2026-12-26",
      },
    ],
    toc: parsed.toc,
    prev: {
      id: "primeros-pasos",
      slug: "primeros-pasos",
      category: "user-guides",
      order: 1,
      title: "Primeros pasos",
      summary: "",
      readTime: "3 min",
      updatedAt: "2026-12-26",
    },
    next: {
      id: "que-es-1cc",
      slug: "que-es-1cc-arcade-verificar-records",
      category: "arcade-guides",
      order: 1,
      title: "¿Qué es un 1CC?",
      summary: "",
      readTime: "5 min",
      updatedAt: "2026-12-26",
    },
    children: <WikiMarkdownRenderer blocks={parsed.blocks} />,
  },
};
