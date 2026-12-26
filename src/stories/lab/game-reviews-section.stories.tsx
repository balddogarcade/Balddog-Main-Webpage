import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Star } from "lucide-react";
import { computeReviewCategoryAverages, ratingToPercent } from "@/lib/reviews-utils";

interface ReviewSummaryPreviewProps {
  reviews: Array<{
    gameplay: number;
    art_sound: number;
    difficulty_1cc: number;
    addiction: number;
    comment: string;
    author: string;
  }>;
}

function ReviewSummaryPreview({ reviews }: ReviewSummaryPreviewProps) {
  const summary = computeReviewCategoryAverages(reviews);
  const categories = [
    { label: "Gameplay", val: summary.gameplay, barClass: "bg-arcade-cyan" },
    { label: "Arte / Sonido", val: summary.art_sound, barClass: "bg-arcade-magenta" },
    { label: "Dificultad 1CC", val: summary.difficulty_1cc, barClass: "bg-arcade-amber" },
    { label: "Adicción", val: summary.addiction, barClass: "bg-emerald-400" },
  ];
  return (
    <div className="w-[540px] max-w-full bg-carbon border border-charcoal p-4 space-y-4 text-pure-white">
      <div className="bg-obsidian border border-charcoal p-4 grid grid-cols-1 sm:grid-cols-[110px_1fr] gap-4 items-center">
        <div className="flex flex-col items-center sm:border-r sm:border-charcoal sm:pr-4">
          <span className="font-mono text-[10px] uppercase text-muted-gray">Promedio</span>
          <div className="inline-flex items-center gap-1 mt-1">
            <Star className="h-4 w-4 text-arcade-amber" />
            <span className="font-display text-2xl font-bold tabular-nums">
              {summary.overallAverage.toFixed(1)}
            </span>
          </div>
          <span className="font-mono text-[10px] text-muted-gray">{summary.count} reseñas</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2">
          {categories.map((cat) => (
            <div key={cat.label} className="space-y-1">
              <div className="flex justify-between font-mono text-[10px] uppercase">
                <span className="text-silver-gray">{cat.label}</span>
                <span className="font-bold tabular-nums">{cat.val.toFixed(1)} / 5</span>
              </div>
              <div className="h-1.5 w-full bg-pure-black overflow-hidden">
                <div className={`h-full ${cat.barClass}`} style={{ width: `${ratingToPercent(cat.val)}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const meta: Meta<typeof ReviewSummaryPreview> = {
  title: "Lab/GameReviewsSummary",
  component: ReviewSummaryPreview,
  parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<typeof ReviewSummaryPreview>;

export const WithReviews: Story = {
  args: {
    reviews: [
      { gameplay: 5, art_sound: 5, difficulty_1cc: 4, addiction: 5, comment: "Obra maestra de NeoGeo.", author: "cjbaezilla" },
      { gameplay: 4, art_sound: 5, difficulty_1cc: 3, addiction: 4, comment: "Excelente ritmo 1CC.", author: "kof_master" },
    ],
  },
};

export const Empty: Story = {
  args: {
    reviews: [],
  },
};
