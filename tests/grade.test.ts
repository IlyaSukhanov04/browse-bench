import { describe, expect, it } from 'vitest';
import { colorStats, harmonize, sharpen } from '../src/core/grade';
import { createPixels } from '../src/core/pixels';
import { at, paint, solid } from './helpers';

const subject = paint(solid(40, 40, [150, 140, 135]), 0, 0, 20, 40, [100, 95, 90]);
const warm = colorStats(paint(solid(40, 40, [250, 150, 40]), 0, 0, 20, 40, [120, 30, 10]));

describe('colorStats', () => {
  it('has no spread on a flat image', () => {
    const { std } = colorStats(solid(10, 10, [40, 80, 160]));
    for (const s of std) expect(s).toBeLessThan(0.05);
  });

  it('ignores transparent pixels', () => {
    const cut = paint(createPixels(20, 20, [0, 255, 0, 0]), 5, 5, 10, 10, [200, 40, 40]);
    const flat = colorStats(solid(10, 10, [200, 40, 40]));
    colorStats(cut).mean.forEach((m, c) => expect(m).toBeCloseTo(flat.mean[c], 1));
  });
});

describe('harmonize', () => {
  it('returns the same image at zero strength', () => {
    expect(harmonize(subject, warm, 0)).toBe(subject);
  });

  it('moves the mean towards the reference, further at higher strength', () => {
    const gap = (strength: number) => {
      const { mean } = colorStats(harmonize(subject, warm, strength));
      return Math.hypot(...mean.map((m, c) => m - warm.mean[c]));
    };
    expect(gap(0.5)).toBeLessThan(gap(0));
    expect(gap(1)).toBeLessThan(gap(0.5));
  });

  it('never shifts colour past its limit', () => {
    const before = colorStats(subject).mean;
    const after = colorStats(harmonize(subject, { mean: [50, 90, -90], std: [20, 20, 20] }, 1)).mean;
    expect(after[1] - before[1]).toBeLessThan(17);
    expect(before[2] - after[2]).toBeLessThan(17);
  });

  it('keeps alpha as it was', () => {
    const cut = paint(createPixels(20, 20), 5, 5, 10, 10, [200, 40, 40], 120);
    const out = harmonize(cut, warm, 1);
    expect(at(out, 7, 7)[3]).toBe(120);
    expect(at(out, 0, 0)).toEqual([0, 0, 0, 0]);
  });
});

describe('sharpen', () => {
  const edge = paint(solid(40, 10, [80, 80, 80]), 20, 0, 20, 10, [160, 160, 160]);

  it('increases the step across an edge and leaves flat areas alone', () => {
    const out = sharpen(edge, 1, 2);
    expect(at(out, 20, 5)[0]).toBeGreaterThan(165);
    expect(at(out, 19, 5)[0]).toBeLessThan(75);
    expect(at(out, 2, 5)[0]).toBe(80);
  });

  it('does nothing at zero', () => {
    expect(sharpen(edge, 0, 2)).toBe(edge);
  });
});
