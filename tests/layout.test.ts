import { describe, expect, it } from 'vitest';
import {
  buildSequence,
  layoutFeed,
  neighbourSlots,
  randomShelfSlot,
  randomTargetSlot,
  type CardBox,
  type Device,
  type Surface,
} from '../src/core/layout';

const overlaps = (a: CardBox, b: CardBox) =>
  a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.y < b.y + b.h - 1e-6 && b.y < a.y + a.h - 1e-6;

const cases: [Surface, Device, number][] = [
  ['home', 'desktop', 1200],
  ['home', 'mobile', 390],
  ['vertical', 'desktop', 1000],
  ['vertical', 'mobile', 390],
  ['row', 'desktop', 1000],
  ['row', 'mobile', 390],
];

describe.each(cases)('layoutFeed %s on %s', (surface, device, width) => {
  const layout = layoutFeed(surface, device, width, 24);

  it('places every card inside the content without overlaps', () => {
    expect(layout.boxes).toHaveLength(24);
    for (const a of layout.boxes) {
      expect(a.x).toBeGreaterThanOrEqual(0);
      expect(a.x + a.w).toBeLessThanOrEqual(layout.width + 1e-6);
      expect(a.y + a.h).toBeLessThanOrEqual(layout.height + 1e-6);
      for (const b of layout.boxes) if (a.slot < b.slot) expect(overlaps(a, b)).toBe(false);
    }
  });

  it('keeps the image ratio of the surface', () => {
    const { w, imageH } = layout.boxes[0];
    expect(w / imageH).toBeCloseTo(surface === 'vertical' ? 3 / 4 : 16 / 9, 1);
  });
});

describe('layoutFeed columns', () => {
  it('adapts to the device and the width', () => {
    expect(layoutFeed('home', 'mobile', 390, 10).columns).toBe(1);
    expect(layoutFeed('vertical', 'mobile', 390, 10).columns).toBe(3);
    expect(layoutFeed('home', 'desktop', 600, 10).columns).toBe(2);
    expect(layoutFeed('home', 'desktop', 1200, 10).columns).toBe(4);
  });

  it('scrolls shelves sideways and grids down', () => {
    expect(layoutFeed('row', 'desktop', 900, 24).axis).toBe('x');
    expect(layoutFeed('home', 'desktop', 900, 24).axis).toBe('y');
  });
});

describe('buildSequence', () => {
  const options = { count: 40, niche: [0, 1, 2, 3, 4, 5], others: [6, 7, 8, 9, 10, 11], targetSlot: 17, seed: 9 };

  it('places the tested card exactly once, in its slot', () => {
    const seq = buildSequence(options);
    expect(seq).toHaveLength(40);
    expect(seq.indexOf(null)).toBe(17);
    expect(seq.lastIndexOf(null)).toBe(17);
  });

  it('is repeatable for a seed and changes with it', () => {
    expect(buildSequence(options)).toEqual(buildSequence(options));
    expect(buildSequence(options)).not.toEqual(buildSequence({ ...options, seed: 10 }));
  });

  it('does not repeat a rival within the last five cards', () => {
    const seq = buildSequence(options).filter((r) => r !== null);
    seq.forEach((r, i) => expect(seq.slice(Math.max(0, i - 5), i)).not.toContain(r));
  });

  it('survives a tiny pool', () => {
    expect(buildSequence({ ...options, niche: [0], others: [] })).toHaveLength(40);
  });
});

describe('target placement', () => {
  it('stays in the middle stretch of the feed', () => {
    for (let seed = 0; seed < 200; seed++) {
      const slot = randomTargetSlot(40, seed);
      expect(slot).toBeGreaterThanOrEqual(16);
      expect(slot).toBeLessThan(30);
    }
  });

  it('hides the card partway along a shelf', () => {
    const seen = new Set<number>();
    for (let seed = 0; seed < 200; seed++) {
      const slot = randomShelfSlot(18, seed);
      seen.add(Math.floor(slot / 18));
      expect(slot % 18).toBeGreaterThanOrEqual(7);
      expect(slot % 18).toBeLessThan(14);
    }
    expect([...seen].sort()).toEqual([0, 1, 2]);
  });

  it('stays on the shelves that are in view', () => {
    for (let seed = 0; seed < 50; seed++) expect(randomShelfSlot(18, seed, 1)).toBeLessThan(18);
  });

  it('lists the cards around a slot', () => {
    const layout = layoutFeed('home', 'desktop', 1200, 24);
    expect(neighbourSlots(layout, 9).sort((a, b) => a - b)).toEqual([4, 5, 6, 8, 10, 12, 13, 14]);
    expect(neighbourSlots(layoutFeed('home', 'mobile', 390, 10), 4)).toEqual([3, 5]);
  });
});
