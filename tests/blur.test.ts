import { describe, expect, it } from 'vitest';
import { blurPlane, gaussianBlur, gaussianKernel, squintSurvival } from '../src/core/blur';
import { at, checker, paint, solid } from './helpers';

describe('gaussianKernel', () => {
  it('is normalised, symmetric and peaks in the middle', () => {
    const k = gaussianKernel(2);
    expect(k.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5);
    expect(k[0]).toBeCloseTo(k[k.length - 1], 6);
    expect(Math.max(...k)).toBe(k[(k.length - 1) / 2]);
  });

  it('is the identity at zero', () => {
    expect([...gaussianKernel(0)]).toEqual([1]);
  });
});

describe('gaussianBlur', () => {
  it('leaves a flat image alone, edges included', () => {
    const out = gaussianBlur(solid(12, 9, [40, 90, 200]), 3);
    expect(at(out, 0, 0)).toEqual([40, 90, 200, 255]);
    expect(at(out, 11, 8)).toEqual([40, 90, 200, 255]);
  });

  it('softens a hard edge into a ramp', () => {
    const out = gaussianBlur(paint(solid(30, 5, [0, 0, 0]), 15, 0, 15, 5, [255, 255, 255]), 2);
    const row = [10, 13, 15, 17, 20].map((x) => at(out, x, 2)[0]);
    expect([...row].sort((a, b) => a - b)).toEqual(row);
    expect(row[2]).toBeGreaterThan(100);
    expect(row[2]).toBeLessThan(180);
  });
});

describe('blurPlane', () => {
  it('keeps the energy of an impulse away from the borders', () => {
    const plane = new Float32Array(61 * 41);
    plane[20 * 61 + 30] = 1;
    const out = blurPlane(plane, 61, 41, 3);
    expect(out.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 3);
    expect(out[20 * 61 + 27]).toBeCloseTo(out[20 * 61 + 33], 6);
    expect(out[17 * 61 + 30]).toBeCloseTo(out[20 * 61 + 27], 6);
  });

  it('does not modify its input and handles radii wider than the image', () => {
    const plane = new Float32Array([0, 1, 0, 1]);
    const out = blurPlane(plane, 2, 2, 12);
    expect([...plane]).toEqual([0, 1, 0, 1]);
    for (const v of out) expect(v).toBeCloseTo(0.5, 1);
  });
});

describe('squintSurvival', () => {
  const black = [0, 0, 0] as const;
  const white = [255, 255, 255] as const;

  it('keeps bold shapes and loses fine texture', () => {
    const bold = paint(solid(160, 90, black), 80, 0, 80, 90, white);
    const busy = checker(160, 90, 2, black, white);
    expect(squintSurvival(bold, 5)).toBeGreaterThan(0.85);
    expect(squintSurvival(busy, 5)).toBeLessThan(0.1);
  });

  it('falls as the squint gets harder and is zero on a flat image', () => {
    const px = checker(160, 90, 20, black, white);
    expect(squintSurvival(px, 10)).toBeLessThan(squintSurvival(px, 3));
    expect(squintSurvival(solid(40, 40, white), 4)).toBe(0);
  });
});
