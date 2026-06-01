import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  deltaE,
  labToRgb,
  linearToSrgb,
  parseHex,
  readableInk,
  relativeLuminance,
  rgbToLab,
  srgbToLinear,
  toHex,
  wcagGrade,
  type RGB,
} from '../src/core/color';

const BLACK: RGB = [0, 0, 0];
const WHITE: RGB = [255, 255, 255];

describe('luminance and contrast', () => {
  it('anchors black at 0 and white at 1', () => {
    expect(relativeLuminance(BLACK)).toBe(0);
    expect(relativeLuminance(WHITE)).toBeCloseTo(1, 5);
  });

  it('weights green above red above blue', () => {
    const [r, g, b] = [relativeLuminance([255, 0, 0]), relativeLuminance([0, 255, 0]), relativeLuminance([0, 0, 255])];
    expect(r).toBeCloseTo(0.2126, 4);
    expect(g).toBeCloseTo(0.7152, 4);
    expect(b).toBeCloseTo(0.0722, 4);
  });

  it('gives 21:1 for black on white, in either order', () => {
    expect(contrastRatio(BLACK, WHITE)).toBeCloseTo(21, 3);
    expect(contrastRatio(WHITE, BLACK)).toBeCloseTo(21, 3);
  });

  it('matches the well-known #767676 AA boundary on white', () => {
    expect(contrastRatio(parseHex('#767676'), WHITE)).toBeCloseTo(4.54, 2);
  });

  it('grades large and body text by their own thresholds', () => {
    expect(wcagGrade(4.5)).toBe('AAA');
    expect(wcagGrade(3)).toBe('AA');
    expect(wcagGrade(2.99)).toBe('Fail');
    expect(wcagGrade(4.5, false)).toBe('AA');
    expect(wcagGrade(7, false)).toBe('AAA');
  });

  it('picks the ink that reads best', () => {
    expect(readableInk(parseHex('#ffd21f'))).toEqual([15, 15, 15]);
    expect(readableInk(parseHex('#1a2a6c'))).toEqual([255, 255, 255]);
  });
});

describe('conversions', () => {
  it('round-trips every channel through linear light', () => {
    for (let v = 0; v < 256; v++) expect(Math.round(linearToSrgb(srgbToLinear(v)))).toBe(v);
  });

  it('parses short and long hex and rejects junk', () => {
    expect(parseHex('#f80')).toEqual([255, 136, 0]);
    expect(parseHex('0b3bff')).toEqual([11, 59, 255]);
    expect(toHex([255, 136, 0])).toBe('#ff8800');
    expect(() => parseHex('#12')).toThrow();
  });

  it('places white and mid grey correctly in Lab', () => {
    const [l, a, b] = rgbToLab(WHITE);
    expect(l).toBeCloseTo(100, 1);
    expect(Math.abs(a)).toBeLessThan(0.1);
    expect(Math.abs(b)).toBeLessThan(0.1);
    expect(rgbToLab([119, 119, 119])[0]).toBeCloseTo(50, 0);
  });

  it('round-trips Lab within one 8-bit step', () => {
    for (const rgb of [[12, 200, 90], [250, 30, 60], [18, 40, 220], [128, 128, 128]] as RGB[]) {
      const back = labToRgb(rgbToLab(rgb));
      back.forEach((v, i) => expect(Math.abs(v - rgb[i])).toBeLessThan(1));
    }
  });

  it('measures zero distance to itself and a large one across hues', () => {
    const red = rgbToLab([255, 0, 0]);
    expect(deltaE(red, red)).toBe(0);
    expect(deltaE(red, rgbToLab([0, 0, 255]))).toBeGreaterThan(100);
  });
});
