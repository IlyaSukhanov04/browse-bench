import type { Rect } from '../core/geometry';
import { FULL } from '../core/geometry';
import type { Pixels } from '../core/pixels';

export function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('This browser cannot create a 2D canvas.');
  return [canvas, ctx];
}

/** Decode an uploaded image, scaled down so its longest side is at most `maxSide`. */
export async function decodeImage(file: Blob, maxSide = 1920): Promise<HTMLCanvasElement> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('That file could not be read as an image. Try a PNG, JPG or WebP.');
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const [canvas, ctx] = makeCanvas(bitmap.width * scale, bitmap.height * scale);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

/** Read a canvas, or a normalised crop of it, at the given size. */
export function readPixels(source: HTMLCanvasElement, width: number, height: number, crop: Rect = FULL): Pixels {
  const [, ctx] = makeCanvas(width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    source,
    crop.x * source.width,
    crop.y * source.height,
    crop.w * source.width,
    crop.h * source.height,
    0,
    0,
    Math.round(width),
    Math.round(height),
  );
  return ctx.getImageData(0, 0, Math.round(width), Math.round(height));
}

export function toCanvas(px: Pixels): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(px.width, px.height);
  ctx.putImageData(new ImageData(px.data, px.width, px.height), 0, 0);
  return canvas;
}

export function toUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/jpeg', 0.92);
}
