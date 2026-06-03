import { describe, expect, it } from 'vitest';
import { area, intersect, project, unproject } from '../src/core/geometry';
import { coverCrop, findConflicts, hiddenShare, RATIO, zonesFor } from '../src/core/safeZones';

describe('geometry', () => {
  it('intersects rects and rejects ones that only touch', () => {
    expect(intersect({ x: 0, y: 0, w: 0.5, h: 0.5 }, { x: 0.25, y: 0.25, w: 0.5, h: 0.5 })).toEqual({
      x: 0.25,
      y: 0.25,
      w: 0.25,
      h: 0.25,
    });
    expect(intersect({ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 })).toBeNull();
  });

  it('projects into a crop and back', () => {
    const visible = { x: 0.25, y: 0, w: 0.5, h: 1 };
    const rect = { x: 0.3, y: 0.2, w: 0.1, h: 0.4 };
    const back = unproject(project(rect, visible)!, visible);
    for (const key of ['x', 'y', 'w', 'h'] as const) expect(back[key]).toBeCloseTo(rect[key], 10);
    expect(project({ x: 0, y: 0, w: 0.2, h: 1 }, visible)).toBeNull();
  });
});

describe('coverCrop', () => {
  it('keeps everything when the ratios match', () => {
    expect(coverCrop(RATIO.wide, RATIO.wide)).toEqual({ x: 0, y: 0, w: 1, h: 1 });
  });

  it('cuts a 16:9 image to 42% of its width for a 3:4 cover', () => {
    const crop = coverCrop(RATIO.wide, RATIO.cover);
    expect(crop.w).toBeCloseTo(0.421875, 6);
    expect(crop.x).toBeCloseTo((1 - 0.421875) / 2, 6);
    expect(crop.h).toBe(1);
  });

  it('cuts height when the source is taller than the frame', () => {
    const crop = coverCrop(RATIO.tall, RATIO.cover);
    expect(crop.w).toBe(1);
    expect(crop.h).toBeCloseTo(0.75, 6);
  });

  it('slides with focus and never leaves the image', () => {
    expect(coverCrop(RATIO.wide, RATIO.cover, 0).x).toBe(0);
    const right = coverCrop(RATIO.wide, RATIO.cover, 5);
    expect(right.x + right.w).toBeCloseTo(1, 10);
  });
});

describe('zonesFor', () => {
  it('puts the timestamp in the bottom right corner', () => {
    const [zone] = zonesFor('timestamp', RATIO.wide);
    expect(zone.rect.x + zone.rect.w).toBeCloseTo(1, 10);
    expect(zone.rect.y + zone.rect.h).toBeCloseTo(1, 10);
  });

  it('accounts for the whole image between the 3:4 crop and what is lost', () => {
    const zones = zonesFor('reels', RATIO.wide, 0.3);
    expect(zones.reduce((sum, z) => sum + area(z.rect), 0)).toBeCloseTo(1, 10);
  });

  it('keeps every Shorts dead zone inside the visible 9:16 frame', () => {
    const zones = zonesFor('shorts', RATIO.wide);
    const frame = zones.find((z) => z.kind === 'keep')!.rect;
    const covered = zones.filter((z) => z.kind === 'covered');
    expect(covered).toHaveLength(3);
    for (const z of covered) {
      expect(z.rect.x).toBeGreaterThanOrEqual(frame.x - 1e-9);
      expect(z.rect.x + z.rect.w).toBeLessThanOrEqual(frame.x + frame.w + 1e-9);
    }
  });

  it('crops nothing from a source that is already 9:16', () => {
    expect(zonesFor('shorts', RATIO.tall).filter((z) => z.kind === 'cropped')).toHaveLength(0);
  });
});

describe('conflicts', () => {
  const zones = zonesFor('timestamp', RATIO.wide);

  it('flags text under the timestamp', () => {
    const [hit] = findConflicts({ x: 0.7, y: 0.8, w: 0.3, h: 0.2 }, zones);
    expect(hit.zone.label).toBe('Timestamp');
    expect(hit.share).toBeCloseTo((0.18 * 0.15) / (0.3 * 0.2), 6);
  });

  it('is clear when text sits top left', () => {
    expect(findConflicts({ x: 0.05, y: 0.05, w: 0.4, h: 0.3 }, zones)).toEqual([]);
    expect(hiddenShare({ x: 0.05, y: 0.05, w: 0.4, h: 0.3 }, zones)).toBe(0);
  });

  it('adds up to fully hidden when the crop removes the text', () => {
    expect(hiddenShare({ x: 0, y: 0.1, w: 0.2, h: 0.2 }, zonesFor('reels', RATIO.wide))).toBeCloseTo(1, 6);
  });
});
