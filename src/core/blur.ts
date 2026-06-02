import { lightnessMap, meanStd } from './luminance';
import { clamp, createPixels, type Pixels } from './pixels';

export function gaussianKernel(sigma: number): Float32Array {
  if (sigma <= 0) return new Float32Array([1]);
  const radius = Math.ceil(sigma * 3);
  const kernel = new Float32Array(radius * 2 + 1);
  let sum = 0;
  for (let i = -radius; i <= radius; i++) {
    const v = Math.exp(-(i * i) / (2 * sigma * sigma));
    kernel[i + radius] = v;
    sum += v;
  }
  return kernel.map((v) => v / sum);
}

/** Separable Gaussian blur with clamped edges. Meant for opaque images. */
export function gaussianBlur(px: Pixels, sigma: number): Pixels {
  const { width, height } = px;
  const kernel = gaussianKernel(sigma);
  const radius = (kernel.length - 1) / 2;
  const mid = new Float32Array(px.data.length);
  const out = createPixels(width, height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let c = 0; c < 4; c++) {
        let acc = 0;
        for (let k = -radius; k <= radius; k++) {
          acc += px.data[(y * width + clamp(x + k, 0, width - 1)) * 4 + c] * kernel[k + radius];
        }
        mid[(y * width + x) * 4 + c] = acc;
      }
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let c = 0; c < 4; c++) {
        let acc = 0;
        for (let k = -radius; k <= radius; k++) {
          acc += mid[(clamp(y + k, 0, height - 1) * width + x) * 4 + c] * kernel[k + radius];
        }
        out.data[(y * width + x) * 4 + c] = acc;
      }
    }
  }
  return out;
}

function boxPass(src: Float32Array, dst: Float32Array, width: number, height: number, radius: number): void {
  // Blurs along x and writes transposed, so running it twice blurs both axes.
  const norm = 1 / (radius * 2 + 1);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    const first = src[row];
    const last = src[row + width - 1];
    let acc = first * radius;
    for (let x = 0; x <= radius; x++) acc += x < width ? src[row + x] : last;
    for (let x = 0; x < width; x++) {
      dst[x * height + y] = acc * norm;
      const add = x + radius + 1;
      const drop = x - radius;
      acc += (add < width ? src[row + add] : last) - (drop >= 0 ? src[row + drop] : first);
    }
  }
}

/**
 * Near-Gaussian blur of a single plane using three box passes.
 * Cost does not depend on sigma, which keeps large glows and shadows cheap.
 */
export function blurPlane(plane: Float32Array, width: number, height: number, sigma: number): Float32Array {
  const current = Float32Array.from(plane);
  const radius = Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2);
  if (radius < 1) return current;
  const scratch = new Float32Array(plane.length);
  for (let pass = 0; pass < 3; pass++) {
    boxPass(current, scratch, width, height, radius);
    boxPass(scratch, current, height, width, radius);
  }
  return current;
}

/**
 * Share of lightness contrast that is still there after a squint, 0..1.
 * Big shapes with clear light/dark separation survive, fine detail does not.
 */
export function squintSurvival(px: Pixels, sigma: number): number {
  const before = lightnessMap(px);
  const base = meanStd(before).std;
  if (base < 0.005) return 0;
  return clamp(meanStd(blurPlane(before, px.width, px.height, sigma)).std / base, 0, 1);
}
