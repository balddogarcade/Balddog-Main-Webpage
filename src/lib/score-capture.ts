export interface Peak1ccScoreInput {
  currentPeak: number;
  frameScore: number;
  creditsUsed: number;
  is1ccDisqualified: boolean;
}

/**
 * Tracks the highest score reached during a valid 1-credit run so a RAM reset
 * on Game Over / Continue / Attract mode never overwrites the player's peak score.
 */
export function computeNextPeak1ccScore({
  currentPeak,
  frameScore,
  creditsUsed,
  is1ccDisqualified,
}: Peak1ccScoreInput): number {
  if (is1ccDisqualified || creditsUsed !== 1) return currentPeak;
  if (!Number.isFinite(frameScore) || frameScore < 0) return currentPeak;
  return Math.max(currentPeak, Math.floor(frameScore));
}

export interface Pending1ccInput {
  hasLboard: boolean;
  is1ccDisqualified: boolean;
  creditsUsed: number;
  peak1ccScore: number;
  lastSubmittedScore: number;
  maxValidScore?: number | null;
}

/**
 * Synchronizes creditsUsed to 1 if the leaderboard engine already transitioned
 * to active while coin probing missed the coin-in frame.
 */
export function resolveEffectiveCreditsUsed(
  currentCredits: number,
  lboardActive: boolean,
  is1ccDisqualified: boolean
): number {
  if (currentCredits === 0 && lboardActive && !is1ccDisqualified) {
    return 1;
  }
  return currentCredits;
}

/**
 * Returns true when a failed/rejected 1CC submission should roll back the
 * optimistic lastSubmittedScore marker so exit/retry can attempt it again.
 */
export function shouldRollbackSubmittedScore(result: {
  submitted: boolean;
  belowPersonalBest?: boolean;
}): boolean {
  return !result.submitted && !result.belowPersonalBest;
}

/**
 * Returns true when an eligible 1CC run has a higher score than the last
 * exported/submitted score and respects the game's max_valid_score ceiling.
 */
export function hasPending1ccSubmission({
  hasLboard,
  is1ccDisqualified,
  creditsUsed,
  peak1ccScore,
  lastSubmittedScore,
  maxValidScore,
}: Pending1ccInput): boolean {
  if (!hasLboard || is1ccDisqualified || creditsUsed !== 1) return false;
  if (!Number.isFinite(peak1ccScore) || peak1ccScore <= 0) return false;
  if (peak1ccScore <= lastSubmittedScore) return false;
  if (maxValidScore != null && peak1ccScore > maxValidScore) return false;
  return true;
}

export interface FrameCaptureCheckInput extends Pending1ccInput {
  lboardTriggered: boolean;
  prevLboardTriggered: boolean;
  lboardActive: boolean;
  prevLboardActive: boolean;
}

/**
 * Detects rising edge of lboardTriggered or falling edge of lboardActive
 * without re-triggering on every frame while sticky g_lboard_triggered stays true.
 */
export function shouldCaptureOnFrame(input: FrameCaptureCheckInput): boolean {
  if (!hasPending1ccSubmission(input)) return false;
  const triggeredRising = input.lboardTriggered && !input.prevLboardTriggered;
  const activeFalling = input.prevLboardActive && !input.lboardActive;
  return triggeredRising || activeFalling;
}

export interface ExtraCoinGuardInput {
  hasLboard: boolean;
  is1ccDisqualified: boolean;
  creditsUsed: number;
}

/**
 * Returns true when an additional coin input must be masked and gated behind
 * the 2nd-credit 1CC disqualification confirmation dialog.
 */
export function shouldInterceptExtraCoin({
  hasLboard,
  is1ccDisqualified,
  creditsUsed,
}: ExtraCoinGuardInput): boolean {
  return hasLboard && !is1ccDisqualified && creditsUsed >= 1;
}

export const MIN_BOOT_FRAMES_FOR_COIN = 240;

/**
 * Per-game minimum boot frames before coin inputs are accepted.
 * Games with long hardware POST/title initialization (e.g. Gaelco's biomtoy)
 * can mutate unrelated RAM bytes on coin-port reads before the credit handler
 * is ready, causing false-positive CoinProbe acceptance.
 */
export const GAME_MIN_BOOT_FRAMES: Record<string, number> = {
  biomtoy: 1020,
};

export function getMinBootFramesForCoin(gameSlug?: string): number {
  if (!gameSlug) return MIN_BOOT_FRAMES_FOR_COIN;
  return GAME_MIN_BOOT_FRAMES[gameSlug] ?? MIN_BOOT_FRAMES_FOR_COIN;
}

export interface CoinPulseGuardInput extends ExtraCoinGuardInput {
  pendingCoinFrames: number;
  awaitingCoinProbe: boolean;
  frameCount?: number;
  gameSlug?: string;
}

/**
 * Prevents overlapping coin pulses from queueing multiple credits before the
 * worker finishes probing the previous coin edge, and blocks coins during initial ROM POST.
 */
export function canStartCoinPulse({
  pendingCoinFrames,
  awaitingCoinProbe,
  frameCount,
  gameSlug,
  hasLboard,
  is1ccDisqualified,
  creditsUsed,
}: CoinPulseGuardInput): boolean {
  if (
    typeof frameCount === "number" &&
    frameCount < getMinBootFramesForCoin(gameSlug)
  ) {
    return false;
  }
  if (shouldInterceptExtraCoin({ hasLboard, is1ccDisqualified, creditsUsed })) {
    return false;
  }
  if (pendingCoinFrames > 0 || awaitingCoinProbe) {
    return false;
  }
  return true;
}
