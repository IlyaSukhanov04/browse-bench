import { describe, expect, it } from 'vitest';
import { deltaE, rgbToLab, type RGB } from '../src/core/color';
import { asLight, extractPalette, paletteContrast, paletteRoles } from '../src/core/palette';
import { createPixels } from '../src/core/pixels';
import { paint, solid } from './helpers';

const NAVY: RGB = [18, 32, 90];
const YELLOW: RGB = [255, 210, 30];
const RED: RGB = [220, 40, 40];
const near = (a: RGB, b: RGB) => deltaE(rgbToLab(a), rgbToLab(b)) < 4;

function poster() {
  const px = solid(100, 60, NAVY);
  paint(px, 60, 0, 40, 40, YELLOW);
  paint(px, 0, 50, 30, 10, RED);
  return px;
}

describe('extractPalette', () => {
  it('returns one swatch for a flat image', () => {
    expect(extractPalette(solid(30, 30, RED))).toEqual([{ rgb: RED, share: 1 }]);
  });

  it('recovers flat colours with their shares, largest first', () => {
    const palette = extractPalette(poster());
    expect(palette).toHaveLength(3);
    expect(near(palette[0].rgb, NAVY)).toBe(true);
    expect(near(palette[1].rgb, YELLOW)).toBe(true);
    expect(near(palette[2].rgb, RED)).toBe(true);
    expect(palette[1].share).toBeCloseTo(1600 / 6000, 2);
    expect(palette[2].share).toBeCloseTo(300 / 6000, 2);
  });

  it('merges near-identical shades', () => {
    const px = solid(40, 40, [200, 40, 40]);
    paint(px, 0, 0, 20, 40, [206, 44, 42]);
    expect(extractPalette(px)).toHaveLength(1);
  });

  it('ignores transparent pixels and respects the size limit', () => {
    const cutout = paint(createPixels(40, 40), 10, 10, 20, 20, YELLOW);
    expect(extractPalette(cutout)).toEqual([{ rgb: YELLOW, share: 1 }]);
    expect(extractPalette(createPixels(10, 10))).toEqual([]);
    expect(extractPalette(poster(), 2)).toHaveLength(2);
  });
});

describe('paletteRoles', () => {
  it('uses the biggest colour as base and the loudest as accent', () => {
    const roles = paletteRoles(extractPalette(poster()));
    expect(near(roles.base, NAVY)).toBe(true);
    expect(near(roles.accent, YELLOW)).toBe(true);
    expect(near(roles.dark, NAVY)).toBe(true);
  });

  it('falls back to neutral ends when the palette has none', () => {
    const roles = paletteRoles([{ rgb: [128, 128, 128], share: 1 }]);
    expect(roles.light).toEqual([255, 255, 255]);
    expect(roles.dark).toEqual([16, 18, 24]);
    expect(paletteRoles([]).base).toBeDefined();
  });
});

describe('asLight', () => {
  it('brightens dark colours and leaves bright ones alone', () => {
    expect(rgbToLab(asLight([90, 50, 20]))[0]).toBeGreaterThanOrEqual(65);
    expect(asLight(YELLOW)).toEqual(YELLOW);
  });
});

describe('paletteContrast', () => {
  it('compares the strongest pair of visible colours', () => {
    expect(paletteContrast([{ rgb: [0, 0, 0], share: 0.5 }, { rgb: [255, 255, 255], share: 0.5 }])).toBeCloseTo(21, 2);
  });

  it('skips colours too small to matter', () => {
    expect(paletteContrast([{ rgb: [0, 0, 0], share: 0.99 }, { rgb: [255, 255, 255], share: 0.01 }])).toBe(1);
  });
});
