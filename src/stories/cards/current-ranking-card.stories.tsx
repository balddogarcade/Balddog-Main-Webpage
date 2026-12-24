import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Image from "next/image";
import { Download, Clock, Gamepad2, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CalculatorReadout } from "@/components/ui/calculator-readout";
import { formatPlayDuration, type ArcadeGameStat } from "@/lib/arcade-stats";
import { mockRankingStats } from "@/stories/fixtures/arcade-mocks";

/**
 * Reference mirror of the private `GamePosterCard` inside `src/components/game-rankings.tsx`.
 * Kept inside Storybook as a visual baseline for A/B/C comparisons.
 */
function BaselineRankingCard({
  game,
  rank,
  mode,
  maxSeconds,
}: {
  game: ArcadeGameStat;
  rank: number;
  mode: "downloads" | "playtime";
  maxSeconds: number;
}) {
  const isFirst = rank === 1;
  const progressPct =
    mode === "playtime" && maxSeconds > 0
      ? Math.max(8, Math.round((game.total_play_seconds / maxSeconds) * 100))
      : 0;

  return (
    <div className="group flex flex-col rounded-none border border-charcoal bg-carbon/90 overflow-hidden hover:border-steel hover:-translate-y-1 transition-all duration-300">
      <div className="relative aspect-[3/4] w-full bg-obsidian overflow-hidden">
        <Image
          src={`/images/covers/${game.slug}.webp`}
          alt={`${game.title} (${game.system})`}
          fill
          unoptimized
          className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1">
          <span
            className={`inline-flex items-center justify-center rounded-none px-2.5 py-1 font-mono text-xs font-bold backdrop-blur-md border ${
              isFirst
                ? mode === "downloads"
                  ? "bg-arcade-magenta/90 text-pure-white border-arcade-magenta"
                  : "bg-arcade-amber/90 text-pure-black border-arcade-amber"
                : "bg-obsidian/85 text-pure-white border-charcoal"
            }`}
          >
            #{rank}
          </span>
          <span className="inline-flex items-center gap-1 rounded-none bg-obsidian/85 border border-steel px-2 py-0.5 text-xs font-mono font-medium text-pure-white backdrop-blur-md">
            <Gamepad2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            {game.max_players}P
          </span>
          {game.is_coop && (
            <span className="inline-flex items-center rounded-none bg-obsidian/85 border border-steel px-2 py-0.5 text-xs font-mono font-medium text-pure-white backdrop-blur-md">
              Co-op
            </span>
          )}
        </div>
        <div className="absolute top-2.5 right-2.5">
          <Badge variant="mono" className="bg-obsidian/85 backdrop-blur-md text-[10px]">
            {game.system}
          </Badge>
        </div>
      </div>
      <div className="p-3.5 flex flex-col justify-between flex-1 space-y-2.5">
        <span className="font-display text-sm font-bold text-pure-white group-hover:text-arcade-magenta transition-colors line-clamp-1 block">
          {game.title}
        </span>
        {mode === "downloads" ? (
          <div className="pt-2 border-t border-charcoal/70 flex items-center justify-between gap-2 text-xs font-mono">
            <CalculatorReadout
              value={game.download_count}
              icon={<Download className="h-4 w-4 shrink-0 text-arcade-amber" aria-hidden="true" />}
              ariaLabel={`Descargas: ${game.download_count}`}
            />
            <span className="inline-flex h-8 shrink-0 items-center gap-1 rounded-none bg-arcade-magenta px-2.5 text-[11px] font-mono font-bold text-pure-white">
              <Play className="h-3 w-3 fill-current" />
              Jugar
            </span>
          </div>
        ) : (
          <div className="pt-2 border-t border-charcoal/70 space-y-1.5 text-xs font-mono">
            <div className="flex items-center justify-between gap-2">
              <CalculatorReadout
                value={formatPlayDuration(game.total_play_seconds)}
                icon={<Clock className="h-4 w-4 shrink-0 text-arcade-amber" aria-hidden="true" />}
                ariaLabel={`Tiempo jugado: ${formatPlayDuration(game.total_play_seconds)}`}
              />
              <span className="inline-flex h-8 shrink-0 items-center gap-1 rounded-none bg-arcade-magenta px-2.5 text-[11px] font-mono font-bold text-pure-white">
                <Play className="h-3 w-3 fill-current" />
                Jugar
              </span>
            </div>
            <div className="h-1 w-full bg-obsidian overflow-hidden">
              <div
                className="h-full bg-arcade-amber"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const meta: Meta<typeof BaselineRankingCard> = {
  title: "Current Cards/GamePosterCard (Rankings)",
  component: BaselineRankingCard,
  tags: ["autodocs"],
  args: {
    game: mockRankingStats[0],
    rank: 1,
    mode: "downloads",
    maxSeconds: mockRankingStats[0].total_play_seconds,
  },
};

export default meta;
type Story = StoryObj<typeof BaselineRankingCard>;

export const TopDownloads: Story = {
  render: () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 max-w-screen-2xl">
      {mockRankingStats.map((game, i) => (
        <BaselineRankingCard
          key={game.slug}
          game={game}
          rank={i + 1}
          mode="downloads"
          maxSeconds={mockRankingStats[0].total_play_seconds}
        />
      ))}
    </div>
  ),
};

export const MostPlayed: Story = {
  render: () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 max-w-screen-2xl">
      {mockRankingStats.map((game, i) => (
        <BaselineRankingCard
          key={game.slug}
          game={game}
          rank={i + 1}
          mode="playtime"
          maxSeconds={mockRankingStats[0].total_play_seconds}
        />
      ))}
    </div>
  ),
};
