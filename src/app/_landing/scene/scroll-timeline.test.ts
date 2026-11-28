import { describe, expect, test } from "bun:test";

import {
  COMPACT_LAYOUT_MAX_WIDTH,
  getServicePlayback,
  SCROLL_SERVICES_FULL,
  SCROLL_WORK_REVEAL,
  SCROLL_WORK_EXIT_START,
  WORK_SEQUENCE_DURATION_S,
  getIntroLayout,
  getIntroRevealDelayMs,
  hasIntroPlaybackReachedReveal,
} from "./scroll-timeline";

describe("intro layout breakpoints", () => {
  test("compact covers phones and small-width devices", () => {
    expect(getIntroLayout(320)).toBe("compact");
    expect(getIntroLayout(COMPACT_LAYOUT_MAX_WIDTH)).toBe("compact");
  });

  test("medium and desktop start just above the compact cap", () => {
    expect(getIntroLayout(COMPACT_LAYOUT_MAX_WIDTH + 1)).toBe("medium");
    expect(getIntroLayout(1400)).toBe("medium");
    expect(getIntroLayout(1401)).toBe("desktop");
  });
});

describe("intro preload reveal", () => {
  test("desktop waits a few seconds of actual playback before the card moves in", () => {
    const delayMs = getIntroRevealDelayMs(false);
    expect(delayMs).toBeGreaterThanOrEqual(1_500);
    expect(delayMs).toBeLessThanOrEqual(2_500);
    expect(hasIntroPlaybackReachedReveal(0, delayMs)).toBe(false);
    expect(hasIntroPlaybackReachedReveal(delayMs / 1000 - 0.05, delayMs)).toBe(
      false,
    );
    expect(hasIntroPlaybackReachedReveal(delayMs / 1000, delayMs)).toBe(true);
  });
});

describe("scroll-triggered service transition", () => {
  test("holds the written introduction before the three panels travel", () => {
    const { duration, easing } = getServicePlayback(0);
    const progressAt = (seconds: number) =>
      SCROLL_SERVICES_FULL * easing(seconds / duration);
    expect(progressAt(0)).toBe(0);
    expect(progressAt(1)).toBeGreaterThanOrEqual(SCROLL_WORK_REVEAL);
    expect(progressAt(1)).toBeLessThan(SCROLL_WORK_EXIT_START);
    expect(progressAt(1 + WORK_SEQUENCE_DURATION_S)).toBeCloseTo(progressAt(1));
    expect(progressAt(duration - 0.3)).toBeGreaterThan(SCROLL_WORK_EXIT_START);
    expect(progressAt(duration)).toBeCloseTo(SCROLL_SERVICES_FULL);
  });

  test("starting partway through the wipe continues from that position", () => {
    const { easing } = getServicePlayback(0.65);
    const samples = Array.from({ length: 51 }, (_, i) => easing(i / 50));
    expect(samples[0]).toBe(0);
    expect(samples.at(-1)).toBe(1);
    expect(samples).toEqual([...samples].sort((a, b) => a - b));
  });
});
