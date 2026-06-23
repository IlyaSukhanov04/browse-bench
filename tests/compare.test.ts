import { describe, expect, it } from 'vitest';
import { clampView, dividerInImage, fitZoom, imageBox, MAX_ZOOM, panBy, zoomAt } from '../src/core/compare';

const stage = { width: 800, height: 450 };
const image = { width: 1280, height: 720 };
const centred = { zoom: 1, cx: 0.5, cy: 0.5 };

describe('fitting', () => {
  it('finds the zoom that shows everything', () => {
    expect(fitZoom(stage, image)).toBeCloseTo(0.625, 10);
    expect(fitZoom({ width: 800, height: 200 }, image)).toBeCloseTo(200 / 720, 10);
  });

  it('fills the stage exactly at fit zoom', () => {
    expect(imageBox({ ...centred, zoom: 0.625 }, stage, image)).toEqual({ x: 0, y: 0, w: 800, h: 450 });
  });

  it('shows real pixels at 100% and doubles them at 200%', () => {
    expect(imageBox(centred, stage, image).w).toBe(1280);
    expect(imageBox({ ...centred, zoom: 2 }, stage, image).w).toBe(2560);
  });
});

describe('clampView', () => {
  it('never lets a zoomed image leave a gap', () => {
    const box = imageBox(clampView({ zoom: 2, cx: 0, cy: 1 }, stage, image), stage, image);
    expect(box.x).toBeCloseTo(0, 6);
    expect(box.y + box.h).toBeCloseTo(stage.height, 6);
  });

  it('centres an image smaller than the stage and limits zoom', () => {
    expect(clampView({ zoom: 0.3, cx: 0.1, cy: 0.9 }, stage, image)).toEqual({ zoom: 0.3, cx: 0.5, cy: 0.5 });
    expect(clampView({ zoom: 99, cx: 0.5, cy: 0.5 }, stage, image).zoom).toBe(MAX_ZOOM);
  });
});

describe('zoomAt and panBy', () => {
  it('keeps the point under the cursor in place', () => {
    const point = { x: 300, y: 260 };
    const under = (view: typeof centred) => {
      const box = imageBox(view, stage, image);
      return [(point.x - box.x) / box.w, (point.y - box.y) / box.h];
    };
    const before = under(centred);
    under(zoomAt(centred, stage, image, point, 2)).forEach((v, i) => expect(v).toBeCloseTo(before[i], 10));
  });

  it('moves the image with the pointer', () => {
    const a = imageBox(centred, stage, image);
    const b = imageBox(panBy(centred, stage, image, 40, -25), stage, image);
    expect(b.x - a.x).toBeCloseTo(40, 6);
    expect(b.y - a.y).toBeCloseTo(-25, 6);
  });
});

describe('dividerInImage', () => {
  it('matches the stage position at fit zoom', () => {
    expect(dividerInImage(0.3, stage, imageBox({ ...centred, zoom: 0.625 }, stage, image))).toBeCloseTo(0.3, 10);
  });

  it('tracks the image while zoomed and stays in range', () => {
    const box = imageBox({ zoom: 2, cx: 0.5, cy: 0.5 }, stage, image);
    expect(dividerInImage(0.5, stage, box)).toBeCloseTo(0.5, 10);
    expect(dividerInImage(0, stage, box)).toBeCloseTo((0.5 * 2560 - 400) / 2560, 10);
    expect(dividerInImage(0, stage, { x: 100, y: 0, w: 600, h: 300 })).toBe(0);
  });
});
