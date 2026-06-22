import { describe, expect, it } from 'vitest';
import type { RGB } from '../src/core/color';
import { createPixels, type Pixels } from '../src/core/pixels';
import {
  addRimLight,
  composeRemix,
  paintBackdrop,
  placeSubject,
  type BackdropStyle,
  type RemixInput,
} from '../src/core/remix';
import { at, paint, solid } from './helpers';

const BLUE: RGB = [40, 80, 200];
const RED: RGB = [220, 40, 40];
const roles = { base: BLUE, accent: [255, 210, 30], dark: [10, 12, 30], light: [255, 255, 255] } as const;

const input = (over: Partial<RemixInput> = {}): RemixInput => ({
  backdrop: solid(128, 72, BLUE),
  subject: solid(20, 40, RED),
  placement: { x: 0.5, y: 1, scale: 0.5 },
  shadow: { opacity: 0, blur: 20, dx: 0, dy: 0 },
  rim: { color: [255, 255, 255], strength: 0, size: 20 },
  text: null,
  textBehind: false,
  sharpness: 0,
  ...over,
});

const sum = (rgb: number[]) => rgb[0] + rgb[1] + rgb[2];

describe('paintBackdrop', () => {
  it.each<BackdropStyle>(['glow', 'burst', 'split', 'fade'])('%s fills the frame and is opaque', (style) => {
    const px = paintBackdrop(style, roles, 64, 36);
    for (let i = 3; i < px.data.length; i += 4) expect(px.data[i]).toBe(255);
    expect(new Set([at(px, 1, 1).join(), at(px, 32, 18).join(), at(px, 62, 34).join()]).size).toBeGreaterThan(1);
  });

  it('split puts the base on the left and the accent on the right', () => {
    const px = paintBackdrop('split', roles, 64, 36);
    expect(at(px, 2, 18).slice(0, 3)).toEqual([...BLUE]);
    expect(at(px, 62, 18).slice(0, 3)).toEqual([...roles.accent]);
  });
});

describe('placeSubject', () => {
  const box = (px: Pixels) => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let y = 0; y < px.height; y++) for (let x = 0; x < px.width; x++) if (at(px, x, y)[3] > 127) (xs.push(x), ys.push(y));
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs) + 1, Math.max(...ys) + 1];
  };

  it('stands the subject on the bottom edge at the requested height', () => {
    expect(box(placeSubject(solid(20, 40, RED), 128, 72, { x: 0.5, y: 1, scale: 0.5 }))).toEqual([55, 36, 73, 72]);
  });

  it('keeps colour clean when shrinking a cut-out a lot', () => {
    const cut = paint(createPixels(400, 400, [0, 255, 0, 0]), 100, 100, 200, 200, RED);
    const out = placeSubject(cut, 60, 60, { x: 0.5, y: 1, scale: 0.5 });
    for (let i = 0; i < out.data.length; i += 4) {
      if (out.data[i + 3] > 0) expect([...out.data.slice(i, i + 3)]).toEqual([...RED]);
    }
  });

  it('mirrors when asked', () => {
    const two = paint(solid(20, 20, RED), 10, 0, 10, 20, BLUE);
    const out = placeSubject(two, 40, 40, { x: 0.5, y: 1, scale: 1, flip: true });
    expect(at(out, 5, 20).slice(0, 3)).toEqual([...BLUE]);
    expect(at(out, 35, 20).slice(0, 3)).toEqual([...RED]);
  });

  it('copes with a subject partly outside the frame', () => {
    const out = placeSubject(solid(20, 40, RED), 64, 36, { x: 0, y: 1.2, scale: 1.5 });
    expect(at(out, 0, 20)[3]).toBe(255);
    expect(at(out, 60, 20)[3]).toBe(0);
  });
});

describe('composeRemix', () => {
  it('puts the subject over the backdrop and leaves both inputs alone', () => {
    const source = input();
    const out = composeRemix(source);
    expect(at(out, 64, 60)).toEqual([...RED, 255]);
    expect(at(out, 5, 5)).toEqual([...BLUE, 255]);
    expect(at(source.backdrop, 64, 60)).toEqual([...BLUE, 255]);
  });

  it('casts a shadow on the side it is offset to', () => {
    const out = composeRemix(input({ shadow: { opacity: 0.8, blur: 30, dx: 60, dy: 0 } }));
    expect(sum(at(out, 75, 60))).toBeLessThan(sum(at(out, 52, 60)));
    expect(at(out, 64, 60)).toEqual([...RED, 255]);
  });

  it('glows outside the subject and lights its inside edge', () => {
    const plain = composeRemix(input());
    const lit = composeRemix(input({ rim: { color: [255, 255, 255], strength: 1, size: 30 } }));
    expect(sum(at(lit, 53, 55))).toBeGreaterThan(sum(at(plain, 53, 55)));
    expect(sum(at(lit, 56, 55))).toBeGreaterThan(sum(at(plain, 56, 55)));
  });

  it('draws text in front of or behind the subject', () => {
    const text = paint(createPixels(128, 72), 40, 50, 50, 10, [255, 255, 255]);
    expect(at(composeRemix(input({ text })), 64, 55)).toEqual([255, 255, 255, 255]);
    const behind = composeRemix(input({ text, textBehind: true }));
    expect(at(behind, 64, 55)).toEqual([...RED, 255]);
    expect(at(behind, 45, 55)).toEqual([255, 255, 255, 255]);
  });

  it('is just the backdrop when there is nothing to add', () => {
    expect([...composeRemix(input({ subject: null })).data]).toEqual([...solid(128, 72, BLUE).data]);
  });

  it('gives the same look at preview and export size', () => {
    const style = { shadow: { opacity: 0.6, blur: 40, dx: 20, dy: 20 } };
    const small = composeRemix(input(style));
    const large = composeRemix(input({ ...style, backdrop: solid(512, 288, BLUE) }));
    for (const [x, y] of [[50, 60], [78, 60], [20, 20]]) {
      at(small, x, y).forEach((v, c) => expect(Math.abs(v - at(large, x * 4 + 2, y * 4 + 2)[c])).toBeLessThan(18));
    }
  });
});

it('addRimLight never changes alpha', () => {
  const layer = paint(createPixels(40, 40), 10, 10, 20, 20, RED);
  const out = addRimLight(layer, { color: [255, 255, 0], strength: 1, size: 40 }, 0.1);
  for (let i = 3; i < out.data.length; i += 4) expect(out.data[i]).toBe(layer.data[i]);
});
