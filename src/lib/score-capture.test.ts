import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canStartCoinPulse,
  computeNextPeak1ccScore,
  hasPending1ccSubmission,
  resolveEffectiveCreditsUsed,
  shouldCaptureOnFrame,
  shouldInterceptExtraCoin,
  shouldRollbackSubmittedScore,
} from "./score-capture.ts";

describe("score-capture", () => {
  it("preserves peak 1CC score when frameScore drops to 0 on Game Over", () => {
    let peak = 0;
    peak = computeNextPeak1ccScore({
      currentPeak: peak,
      frameScore: 31320,
      creditsUsed: 1,
      is1ccDisqualified: false,
    });
    assert.equal(peak, 31320);

    peak = computeNextPeak1ccScore({
      currentPeak: peak,
      frameScore: 50000,
      creditsUsed: 1,
      is1ccDisqualified: false,
    });
    assert.equal(peak, 50000);

    // RAM resets to 0 on Continue / Game Over
    peak = computeNextPeak1ccScore({
      currentPeak: peak,
      frameScore: 0,
      creditsUsed: 1,
      is1ccDisqualified: false,
    });
    assert.equal(peak, 50000);
  });

  it("ignores score updates before 1st credit or after 2nd credit disqualification", () => {
    assert.equal(
      computeNextPeak1ccScore({
        currentPeak: 0,
        frameScore: 12000,
        creditsUsed: 0,
        is1ccDisqualified: false,
      }),
      0
    );
    assert.equal(
      computeNextPeak1ccScore({
        currentPeak: 50000,
        frameScore: 80000,
        creditsUsed: 2,
        is1ccDisqualified: true,
      }),
      50000
    );
  });

  it("captures mid-game trigger and later active->inactive transition at 50000 without spamming sticky frames", () => {
    // Frame 1: mid-game lboardTriggered rising edge at 31,320
    assert.equal(
      shouldCaptureOnFrame({
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 1,
        peak1ccScore: 31320,
        lastSubmittedScore: 0,
        lboardTriggered: true,
        prevLboardTriggered: false,
        lboardActive: false,
        prevLboardActive: true,
      }),
      true
    );

    // Frame 2: sticky lboardTriggered stays true while score climbs to 32,000 -> must NOT spam
    assert.equal(
      shouldCaptureOnFrame({
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 1,
        peak1ccScore: 32000,
        lastSubmittedScore: 31320,
        lboardTriggered: true,
        prevLboardTriggered: true,
        lboardActive: true,
        prevLboardActive: true,
      }),
      false
    );

    // Final frame: player reaches 50,000 and loses all lives (lboardActive true -> false)
    assert.equal(
      shouldCaptureOnFrame({
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 1,
        peak1ccScore: 50000,
        lastSubmittedScore: 31320,
        lboardTriggered: true,
        prevLboardTriggered: true,
        lboardActive: false,
        prevLboardActive: true,
      }),
      true
    );
  });

  it("detects pending 1CC submission for Salir / beforeunload / 2nd credit", () => {
    assert.equal(
      hasPending1ccSubmission({
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 1,
        peak1ccScore: 50000,
        lastSubmittedScore: 31320,
        maxValidScore: 9999999,
      }),
      true
    );

    assert.equal(
      hasPending1ccSubmission({
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 1,
        peak1ccScore: 50000,
        lastSubmittedScore: 50000,
      }),
      false
    );

    assert.equal(
      hasPending1ccSubmission({
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 1,
        peak1ccScore: 99999999,
        lastSubmittedScore: 0,
        maxValidScore: 1000000,
      }),
      false
    );
  });

  it("synchronizes creditsUsed to 1 when lboardActive becomes true while creditsUsed was 0", () => {
    assert.equal(resolveEffectiveCreditsUsed(0, true, false), 1);
    assert.equal(resolveEffectiveCreditsUsed(0, false, false), 0);
    assert.equal(resolveEffectiveCreditsUsed(0, true, true), 0);
    assert.equal(resolveEffectiveCreditsUsed(2, true, false), 2);
  });

  it("rolls back submitted score on failures/rejections but not when below personal best", () => {
    assert.equal(shouldRollbackSubmittedScore({ submitted: true }), false);
    assert.equal(
      shouldRollbackSubmittedScore({ submitted: false, belowPersonalBest: true }),
      false
    );
    assert.equal(
      shouldRollbackSubmittedScore({ submitted: false, belowPersonalBest: false }),
      true
    );
  });

  it("intercepts extra coins only when 1CC leaderboard is active, not disqualified, and >= 1 credit was used", () => {
    assert.equal(
      shouldInterceptExtraCoin({
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 0,
      }),
      false
    );
    assert.equal(
      shouldInterceptExtraCoin({
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 1,
      }),
      true
    );
    assert.equal(
      shouldInterceptExtraCoin({
        hasLboard: true,
        is1ccDisqualified: true,
        creditsUsed: 1,
      }),
      false
    );
    assert.equal(
      shouldInterceptExtraCoin({
        hasLboard: false,
        is1ccDisqualified: false,
        creditsUsed: 1,
      }),
      false
    );
  });

  it("blocks overlapping coin pulses while frames are pending or probe is awaiting worker reply", () => {
    assert.equal(
      canStartCoinPulse({
        pendingCoinFrames: 0,
        awaitingCoinProbe: false,
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 0,
      }),
      true
    );
    assert.equal(
      canStartCoinPulse({
        pendingCoinFrames: 2,
        awaitingCoinProbe: false,
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 0,
      }),
      false
    );
    assert.equal(
      canStartCoinPulse({
        pendingCoinFrames: 0,
        awaitingCoinProbe: true,
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 0,
      }),
      false
    );
    assert.equal(
      canStartCoinPulse({
        pendingCoinFrames: 0,
        awaitingCoinProbe: false,
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 1,
      }),
      false
    );
    assert.equal(
      canStartCoinPulse({
        pendingCoinFrames: 0,
        awaitingCoinProbe: false,
        hasLboard: true,
        is1ccDisqualified: true,
        creditsUsed: 1,
      }),
      true
    );
    assert.equal(
      canStartCoinPulse({
        pendingCoinFrames: 0,
        awaitingCoinProbe: false,
        frameCount: 60,
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 0,
      }),
      false
    );
    assert.equal(
      canStartCoinPulse({
        pendingCoinFrames: 0,
        awaitingCoinProbe: false,
        frameCount: 240,
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 0,
      }),
      true
    );
    assert.equal(
      canStartCoinPulse({
        pendingCoinFrames: 0,
        awaitingCoinProbe: false,
        frameCount: 960,
        gameSlug: "biomtoy",
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 0,
      }),
      false
    );
    assert.equal(
      canStartCoinPulse({
        pendingCoinFrames: 0,
        awaitingCoinProbe: false,
        frameCount: 1020,
        gameSlug: "biomtoy",
        hasLboard: true,
        is1ccDisqualified: false,
        creditsUsed: 0,
      }),
      true
    );
  });
});
