import { describe, expect, it } from 'vitest';
import { exposureOf, judgeTap, scrollOffset, SPEEDS, summarise, timeAtOffset, type Attempt } from '../src/core/scroll';

describe('scrollOffset', () => {
  it('starts at zero and never moves backwards', () => {
    let previous = scrollOffset(0, 800);
    expect(previous).toBe(0);
    for (let t = 0.01; t < 6; t += 0.01) {
      const now = scrollOffset(t, 800);
      expect(now).toBeGreaterThan(previous);
      previous = now;
    }
  });

  it('averages out to the requested speed', () => {
    for (const speed of Object.values(SPEEDS)) expect(scrollOffset(8, speed) / 8).toBeCloseTo(speed, 3);
  });

  it('moves faster at the start of a flick than at the end', () => {
    expect(scrollOffset(0.1, 800)).toBeGreaterThan(3 * (scrollOffset(0.79, 800) - scrollOffset(0.69, 800)));
  });

  it('is undone by timeAtOffset', () => {
    for (const t of [0.05, 0.4, 0.79, 1.3, 4.75]) expect(timeAtOffset(scrollOffset(t, 780), 780)).toBeCloseTo(t, 6);
  });
});

describe('exposureOf', () => {
  it('opens when half the card is in view and closes when half has left', () => {
    const { enter, leave } = exposureOf(2000, 200, 700, 780, 10_000);
    expect(scrollOffset(enter, 780)).toBeCloseTo(2100 - 700, 3);
    expect(scrollOffset(leave, 780)).toBeCloseTo(2100, 3);
  });

  it('is shorter at higher speeds', () => {
    const at = (speed: number) => {
      const e = exposureOf(5000, 200, 700, speed, 20_000);
      return e.leave - e.enter;
    };
    expect(at(SPEEDS.fast)).toBeLessThan(at(SPEEDS.medium));
    expect(at(SPEEDS.medium)).toBeLessThan(at(SPEEDS.slow));
  });

  it('keeps the window open for a moment when the feed ends on the card', () => {
    expect(exposureOf(4900, 200, 700, 780, 4300).leave).toBeCloseTo(timeAtOffset(4300, 780) + 1.5, 6);
  });

  it('counts a card that is visible from the start as entering at zero', () => {
    expect(exposureOf(0, 200, 700, 780, 5000).enter).toBe(0);
  });
});

describe('judgeTap', () => {
  const window = { enter: 2, leave: 3 };

  it('separates caught, early, late and missed', () => {
    expect(judgeTap(2.4, window)).toMatchObject({ verdict: 'caught', exposure: 1 });
    expect(judgeTap(2.4, window).reaction).toBeCloseTo(0.4, 6);
    expect(judgeTap(1.9, window)).toMatchObject({ verdict: 'early', reaction: null });
    expect(judgeTap(4, window).verdict).toBe('late');
    expect(judgeTap(null, window)).toMatchObject({ verdict: 'missed', reaction: null });
  });

  it('allows for reaction delay just after the card leaves', () => {
    expect(judgeTap(3.3, window).verdict).toBe('caught');
  });
});

describe('summarise', () => {
  const caught = (reaction: number): Attempt => ({ verdict: 'caught', reaction, exposure: 1 });

  it('reports rate and median reaction over caught runs', () => {
    const missed: Attempt = { verdict: 'missed', reaction: null, exposure: 1 };
    const s = summarise([caught(0.4), missed, caught(0.9), caught(0.6)]);
    expect(s).toMatchObject({ runs: 4, caught: 3, rate: 0.75, reaction: 0.6 });
    expect(summarise([caught(0.4), caught(0.6)]).reaction).toBeCloseTo(0.5, 6);
  });

  it('handles no runs at all', () => {
    expect(summarise([])).toEqual({ runs: 0, caught: 0, rate: 0, reaction: null });
  });
});
