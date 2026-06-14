import { describe, expect, it } from 'vitest';
import { parseHex } from '../src/core/color';
import { NICHES, RIVALS } from '../src/data/rivals';
import { SAMPLES } from '../src/data/samples';

describe('built-in cards', () => {
  it('gives every niche enough rivals to fill a feed', () => {
    for (const niche of NICHES) expect(RIVALS.filter((r) => r.niche === niche).length).toBeGreaterThanOrEqual(6);
  });

  it('has no duplicate titles', () => {
    const titles = [...RIVALS, ...SAMPLES].map((c) => c.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('uses valid colours throughout', () => {
    for (const { recipe, host } of [...RIVALS, ...SAMPLES]) {
      for (const c of [...recipe.colors, host.skin, host.shirt, host.hairColor]) expect(() => parseHex(c)).not.toThrow();
    }
  });
});
