import { describe, expect, it } from 'vitest';
import { signatureOf, standOut } from '../src/core/attention';
import { paint, solid } from './helpers';

const grey = signatureOf(paint(solid(80, 45, [90, 95, 100]), 0, 0, 40, 45, [120, 124, 130]));
const loud = signatureOf(paint(solid(80, 45, [255, 210, 20]), 0, 0, 30, 45, [15, 15, 20]));

describe('signatureOf', () => {
  it('reads vivid and flat images differently', () => {
    expect(loud.vividness).toBeGreaterThan(grey.vividness * 5);
    expect(loud.contrast).toBeGreaterThan(grey.contrast * 3);
  });
});

describe('standOut', () => {
  it('scores a loud card in a grey feed far above a grey one', () => {
    const feed = [grey, grey, grey, grey];
    expect(standOut(loud, feed).score).toBeGreaterThan(80);
    expect(standOut(grey, feed).score).toBe(25);
  });

  it('drops when the neighbours look the same', () => {
    expect(standOut(loud, [loud, loud, loud]).score).toBeLessThan(standOut(loud, [grey, grey, grey]).score);
  });

  it('is held back by a single lookalike next door', () => {
    expect(standOut(loud, [loud, grey, grey, grey]).score).toBeLessThan(standOut(loud, [grey, grey, grey, grey]).score);
  });

  it('is zero without neighbours', () => {
    expect(standOut(loud, []).score).toBe(0);
  });
});
