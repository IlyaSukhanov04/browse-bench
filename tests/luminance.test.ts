import { describe, expect, it } from 'vitest';
import {
  contrastHeatmap,
  heatColor,
  lightness,
  localContrast,
  luminanceHeatmap,
  luminanceStats,
} from '../src/core/luminance';
import { at, checker, paint, solid } from './helpers';

describe('luminanceStats', () => {
  it('reports no contrast on a flat image', () => {
    const stats = luminanceStats(solid(20, 20, [90, 120, 200]));
    expect(stats.contrast).toBeCloseTo(0, 5);
    expect(stats.range).toBeCloseTo(1, 5);
  });

  it('reports the full range on a black and white split', () => {
    const px = paint(solid(20, 20, [0, 0, 0]), 10, 0, 10, 20, [255, 255, 255]);
    const stats = luminanceStats(px);
    expect(stats.range).toBeCloseTo(21, 2);
    expect(stats.mean).toBeCloseTo(0.5, 2);
    expect(stats.contrast).toBeCloseTo(0.5, 2);
  });

  it('ignores a few stray extreme pixels', () => {
    const px = paint(solid(40, 40, [128, 128, 128]), 0, 0, 4, 4, [255, 255, 255]);
    expect(luminanceStats(px).range).toBeCloseTo(1, 5);
  });
});

describe('heatmaps', () => {
  it('climbs in lightness along the ramp', () => {
    const sums = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => heatColor(t).reduce((a, b) => a + b, 0));
    expect([...sums].sort((a, b) => a - b)).toEqual(sums);
    expect(heatColor(-4)).toEqual(heatColor(0));
    expect(heatColor(9)).toEqual(heatColor(1));
  });

  it('paints bright areas hot and dark areas cold', () => {
    const px = paint(solid(10, 4, [0, 0, 0]), 5, 0, 5, 4, [255, 255, 255]);
    const heat = luminanceHeatmap(px);
    expect(at(heat, 0, 0).slice(0, 3)).toEqual([13, 8, 45]);
    expect(at(heat, 9, 0).slice(0, 3)).toEqual([255, 252, 220]);
  });

  it('puts local contrast on the edge, not in the flat areas', () => {
    const px = paint(solid(40, 20, [0, 0, 0]), 20, 0, 20, 20, [255, 255, 255]);
    const map = localContrast(px, 2);
    expect(map[10 * 40 + 20]).toBeGreaterThan(0.4);
    expect(map[10 * 40 + 5]).toBeCloseTo(0, 5);
    expect(contrastHeatmap(px).data).toHaveLength(40 * 20 * 4);
  });

  it('sees a fine checkerboard as contrast everywhere', () => {
    const map = localContrast(checker(24, 24, 2, [0, 0, 0], [255, 255, 255]), 3);
    expect(Math.min(...map)).toBeGreaterThan(0.35);
  });
});

it('maps luminance to lightness end to end', () => {
  expect(lightness(0)).toBe(0);
  expect(lightness(1)).toBeCloseTo(1, 5);
  expect(lightness(0.1842)).toBeCloseTo(0.5, 2);
});
