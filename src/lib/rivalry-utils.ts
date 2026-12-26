export interface RivalryScoreEntry {
  game_slug: string;
  game_title: string;
  score: number;
}

export interface HeadToHeadMatchup {
  game_slug: string;
  game_title: string;
  my_score: number;
  their_score: number;
  diff: number;
  winner: "me" | "them" | "tie";
}

export interface HeadToHeadSummary {
  commonGamesCount: number;
  myWins: number;
  theirWins: number;
  ties: number;
  matchups: HeadToHeadMatchup[];
  biggestGap: HeadToHeadMatchup | null;
}

export function computeHeadToHeadRivalry(
  myScores: RivalryScoreEntry[],
  theirScores: RivalryScoreEntry[]
): HeadToHeadSummary {
  const myBest = new Map<string, RivalryScoreEntry>();
  for (const s of myScores) {
    if (!s.game_slug) continue;
    const prev = myBest.get(s.game_slug);
    if (!prev || Number(s.score) > Number(prev.score)) {
      myBest.set(s.game_slug, {
        game_slug: s.game_slug,
        game_title: s.game_title || s.game_slug,
        score: Number(s.score) || 0,
      });
    }
  }

  const theirBest = new Map<string, RivalryScoreEntry>();
  for (const s of theirScores) {
    if (!s.game_slug) continue;
    const prev = theirBest.get(s.game_slug);
    if (!prev || Number(s.score) > Number(prev.score)) {
      theirBest.set(s.game_slug, {
        game_slug: s.game_slug,
        game_title: s.game_title || s.game_slug,
        score: Number(s.score) || 0,
      });
    }
  }

  let myWins = 0;
  let theirWins = 0;
  let ties = 0;
  const matchups: HeadToHeadMatchup[] = [];

  for (const [slug, mine] of myBest.entries()) {
    const theirs = theirBest.get(slug);
    if (!theirs) continue;
    const diff = mine.score - theirs.score;
    const winner: "me" | "them" | "tie" =
      diff > 0 ? "me" : diff < 0 ? "them" : "tie";
    if (winner === "me") myWins += 1;
    else if (winner === "them") theirWins += 1;
    else ties += 1;
    matchups.push({
      game_slug: slug,
      game_title: mine.game_title || theirs.game_title,
      my_score: mine.score,
      their_score: theirs.score,
      diff,
      winner,
    });
  }

  matchups.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));

  return {
    commonGamesCount: matchups.length,
    myWins,
    theirWins,
    ties,
    matchups,
    biggestGap: matchups[0] ?? null,
  };
}
