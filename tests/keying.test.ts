import { describe, expect, it } from 'vitest';
import type { RGB } from '../src/core/color';
import { detectKeyColor, featherEdge, isScreen, removeBackground, trimTransparent, type KeyOptions } from '../src/core/keying';
import { createPixels } from '../src/core/pixels';
import { at, paint, solid } from './helpers';

const GREEN: RGB = [30, 180, 70];
const WHITE: RGB = [250, 250, 250];
const SKIN: RGB = [225, 170, 135];
const options = (over: Partial<KeyOptions>): KeyOptions => ({
  key: GREEN,
  tolerance: 30,
  softness: 10,
  reach: 'everywhere',
  despill: 0,
  ...over,
});

/** Person-ish block standing on the bottom edge. */
const studio = (background: RGB) => paint(solid(60, 60, background), 20, 15, 20, 45, SKIN);

describe('detectKeyColor', () => {
  it('reads the backdrop from the border', () => {
    const guess = detectKeyColor(studio(GREEN))!;
    expect(guess.color).toEqual(GREEN);
    expect(guess.share).toBe(1);
  });

  it('returns null for an image that is already cut out', () => {
    expect(detectKeyColor(paint(createPixels(40, 40), 10, 10, 20, 30, SKIN))).toBeNull();
  });
});

describe('removeBackground', () => {
  it('clears the screen and keeps the subject', () => {
    const out = removeBackground(studio(GREEN), options({}));
    expect(at(out, 2, 2)[3]).toBe(0);
    expect(at(out, 30, 40)).toEqual([...SKIN, 255]);
  });

  it('still clears a shadowed part of a vivid screen', () => {
    const px = paint(studio(GREEN), 0, 45, 20, 15, [22, 140, 55]);
    expect(at(removeBackground(px, options({})), 5, 55)[3]).toBe(0);
  });

  it('connected keeps a matching area that the border cannot reach', () => {
    // White shirt inside the subject, white wall outside it.
    const px = paint(studio(WHITE), 26, 30, 8, 8, WHITE);
    const connected = removeBackground(px, options({ key: WHITE, tolerance: 12, reach: 'connected' }));
    expect(at(connected, 2, 2)[3]).toBe(0);
    expect(at(connected, 30, 33)[3]).toBe(255);
    const everywhere = removeBackground(px, options({ key: WHITE, tolerance: 12 }));
    expect(at(everywhere, 30, 33)[3]).toBe(0);
  });

  it('does not eat into brown skin on a white wall at the default tolerance', () => {
    const skin: RGB = [146, 104, 81];
    const px = paint(solid(60, 60, [236, 234, 230]), 20, 15, 20, 45, skin);
    const out = removeBackground(px, options({ key: [215, 213, 209], tolerance: 34, softness: 14, reach: 'connected' }));
    expect(at(out, 2, 2)[3]).toBe(0);
    expect(at(out, 30, 40)[3]).toBe(255);
  });

  it('despill pulls the green tint down to the next channel', () => {
    const px = paint(studio(GREEN), 20, 15, 2, 45, [170, 200, 130]);
    const out = removeBackground(px, options({ despill: 1 }));
    expect(at(out, 21, 30).slice(0, 3)).toEqual([170, 170, 130]);
    expect(at(out, 30, 40).slice(0, 3)).toEqual([...SKIN]);
  });

  it('does not touch its input', () => {
    const px = studio(GREEN);
    removeBackground(px, options({ despill: 1 }));
    expect(at(px, 2, 2)).toEqual([...GREEN, 255]);
  });
});

it('tells a studio screen from a wall', () => {
  expect(isScreen(GREEN)).toBe(true);
  expect(isScreen([40, 100, 210])).toBe(true);
  expect(isScreen([236, 234, 230])).toBe(false);
});

describe('featherEdge', () => {
  const cut = removeBackground(studio(GREEN), options({}));

  it('fades the edge inwards only', () => {
    const out = featherEdge(cut, 6);
    expect(at(out, 18, 40)[3]).toBe(0);
    expect(at(out, 20, 40)[3]).toBeLessThan(60);
    expect(at(out, 30, 40)[3]).toBeGreaterThan(250);
  });

  it('leaves the edge that touches the frame solid', () => {
    expect(at(featherEdge(cut, 6), 30, 59)[3]).toBeGreaterThan(250);
  });

  it('is a no-op at zero', () => {
    expect(featherEdge(cut, 0)).toBe(cut);
  });
});

describe('trimTransparent', () => {
  it('crops to the subject', () => {
    const out = trimTransparent(removeBackground(studio(GREEN), options({})));
    expect([out.width, out.height]).toEqual([20, 45]);
    expect(at(out, 0, 0)).toEqual([...SKIN, 255]);
  });

  it('returns empty and full images unchanged', () => {
    const empty = createPixels(5, 5);
    const full = solid(5, 5, SKIN);
    expect(trimTransparent(empty)).toBe(empty);
    expect(trimTransparent(full)).toBe(full);
  });
});
