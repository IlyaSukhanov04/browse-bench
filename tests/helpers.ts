import type { RGB } from '../src/core/color';
import { createPixels, type Pixels } from '../src/core/pixels';

export function solid(width: number, height: number, [r, g, b]: RGB): Pixels {
  return createPixels(width, height, [r, g, b, 255]);
}

export function paint(px: Pixels, x: number, y: number, w: number, h: number, [r, g, b]: RGB, alpha = 255): Pixels {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) px.data.set([r, g, b, alpha], (yy * px.width + xx) * 4);
  }
  return px;
}

export function at(px: Pixels, x: number, y: number): number[] {
  const i = (y * px.width + x) * 4;
  return [...px.data.slice(i, i + 4)];
}

export function checker(width: number, height: number, cell: number, a: RGB, b: RGB): Pixels {
  const px = solid(width, height, a);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((Math.floor(x / cell) + Math.floor(y / cell)) % 2) paint(px, x, y, 1, 1, b);
    }
  }
  return px;
}
