import { describe, expect, it } from 'vitest';
import type { RGB } from '../src/core/color';
import { FULL, overlapShare } from '../src/core/geometry';
import { findTextRegion, measureTextContrast, otsuThreshold } from '../src/core/textContrast';
import { paint, solid } from './helpers';

/** Rows of thin bars: close enough to lettering for the detector. */
function withBars(background: RGB, ink: RGB, x: number, y: number, w: number, h: number) {
  const px = solid(160, 90, background);
  for (let bar = x; bar < x + w; bar += 5) paint(px, bar, y, 2, h, ink);
  return px;
}

describe('otsuThreshold', () => {
  it('lands between two clusters', () => {
    const t = otsuThreshold([0.1, 0.12, 0.11, 0.8, 0.82, 0.79]);
    expect(t).toBeGreaterThan(0.12);
    expect(t).toBeLessThan(0.79);
  });
});

describe('measureTextContrast', () => {
  it('reads white on black as 21:1', () => {
    const result = measureTextContrast(withBars([0, 0, 0], [255, 255, 255], 40, 30, 60, 20), FULL);
    expect(result.ratio).toBeCloseTo(21, 1);
    expect(result.grade).toBe('AAA');
  });

  it('fails pale yellow on white', () => {
    const result = measureTextContrast(withBars([255, 255, 255], [250, 225, 90], 40, 30, 60, 20), FULL);
    expect(result.ratio).toBeLessThan(1.5);
    expect(result.grade).toBe('Fail');
  });

  it('only looks inside the region it is given', () => {
    const px = withBars([0, 0, 0], [255, 255, 255], 100, 30, 40, 20);
    const flat = measureTextContrast(px, { x: 0, y: 0, w: 0.4, h: 1 });
    expect(flat).toEqual({ ratio: 1, grade: 'Fail', inkShare: 0 });
  });

  it('measures against the local backdrop when it changes under the text', () => {
    // Light lettering on a light sky, with a dark hill below that carries no text.
    const px = withBars([190, 205, 215], [225, 235, 240], 20, 10, 120, 45);
    paint(px, 0, 60, 160, 30, [20, 25, 30]);
    expect(measureTextContrast(px, { x: 0.1, y: 0.1, w: 0.8, h: 0.75 }).ratio).toBeLessThan(2);
  });

  it('reports how much of the region the lettering fills', () => {
    const { inkShare } = measureTextContrast(withBars([0, 0, 0], [255, 255, 255], 0, 0, 160, 90), FULL);
    expect(inkShare).toBeCloseTo(0.4, 1);
  });
});

describe('findTextRegion', () => {
  it('finds a block of lettering', () => {
    const region = findTextRegion(withBars([20, 20, 30], [255, 230, 0], 88, 10, 64, 22));
    expect(region).not.toBeNull();
    const letters = { x: 88 / 160, y: 10 / 90, w: 64 / 160, h: 22 / 90 };
    expect(overlapShare(letters, region!)).toBeGreaterThan(0.8);
  });

  it('finds faint lettering too', () => {
    const region = findTextRegion(withBars([180, 200, 215], [222, 232, 240], 10, 10, 64, 22));
    expect(overlapShare({ x: 10 / 160, y: 10 / 90, w: 64 / 160, h: 22 / 90 }, region!)).toBeGreaterThan(0.8);
  });

  it('returns null when nothing looks like text', () => {
    expect(findTextRegion(solid(160, 90, [80, 80, 80]))).toBeNull();
  });
});
