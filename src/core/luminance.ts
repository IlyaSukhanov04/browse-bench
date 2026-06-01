import { contrastFromLuminance, srgbToLinear, type RGB } from './color';
import { clamp, createPixels, type Pixels } from './pixels';

/** Relative luminance per pixel, 0..1. */
export function luminanceMap(px: Pixels): Float32Array {
  const out = new Float32Array(px.width * px.height);
  for (let i = 0, p = 0; p < out.length; i += 4, p++) {
    out[p] =
      0.2126 * srgbToLinear(px.data[i]) +
      0.7152 * srgbToLinear(px.data[i + 1]) +
      0.0722 * srgbToLinear(px.data[i + 2]);
  }
  return out;
}

/** Luminance to perceived lightness (CIE L* scaled to 0..1). */
export function lightness(y: number): number {
  return (y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y) / 100;
}

export function lightnessMap(px: Pixels): Float32Array {
  const map = luminanceMap(px);
  for (let i = 0; i < map.length; i++) map[i] = lightness(map[i]);
  return map;
}

export function meanStd(values: Float32Array): { mean: number; std: number } {
  if (values.length === 0) return { mean: 0, std: 0 };
  let sum = 0;
  for (const v of values) sum += v;
  const mean = sum / values.length;
  let sq = 0;
  for (const v of values) sq += (v - mean) ** 2;
  return { mean, std: Math.sqrt(sq / values.length) };
}

export interface LuminanceStats {
  /** Mean perceived lightness, 0..1. */
  mean: number;
  /** Standard deviation of perceived lightness (RMS contrast). */
  contrast: number;
  /** Contrast ratio between the 5th and 95th luminance percentiles. */
  range: number;
}

export function luminanceStats(px: Pixels): LuminanceStats {
  const lum = luminanceMap(px);
  const sorted = Float32Array.from(lum).sort();
  const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
  const { mean, std } = meanStd(lum.map(lightness));
  return { mean, contrast: std, range: contrastFromLuminance(at(0.95), at(0.05)) };
}

const RAMP: readonly RGB[] = [
  [13, 8, 45],
  [92, 18, 110],
  [190, 45, 82],
  [243, 120, 35],
  [252, 206, 60],
  [255, 252, 220],
];

/** Dark-to-light heat ramp for t in 0..1. */
export function heatColor(t: number): RGB {
  const x = clamp(t, 0, 1) * (RAMP.length - 1);
  const i = Math.min(RAMP.length - 2, Math.floor(x));
  const f = x - i;
  const a = RAMP[i];
  const b = RAMP[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

function paintMap(values: Float32Array, width: number, height: number): Pixels {
  const out = createPixels(width, height);
  for (let p = 0, i = 0; p < values.length; p++, i += 4) {
    const [r, g, b] = heatColor(values[p]);
    out.data[i] = r;
    out.data[i + 1] = g;
    out.data[i + 2] = b;
    out.data[i + 3] = 255;
  }
  return out;
}

export function luminanceHeatmap(px: Pixels): Pixels {
  return paintMap(lightnessMap(px), px.width, px.height);
}

/** Lightness deviation inside a square window around each pixel, scaled so 0.35 and up reads as hot. */
export function localContrast(px: Pixels, radius = 3): Float32Array {
  const { width, height } = px;
  const map = lightnessMap(px);
  // Summed-area tables keep this linear in pixel count whatever the radius.
  const stride = width + 1;
  const sum = new Float64Array(stride * (height + 1));
  const sq = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    let rowSq = 0;
    for (let x = 0; x < width; x++) {
      const v = map[y * width + x];
      row += v;
      rowSq += v * v;
      sum[(y + 1) * stride + x + 1] = sum[y * stride + x + 1] + row;
      sq[(y + 1) * stride + x + 1] = sq[y * stride + x + 1] + rowSq;
    }
  }
  const out = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius) * stride;
    const y1 = Math.min(height, y + radius + 1) * stride;
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width, x + radius + 1);
      const n = (x1 - x0) * ((y1 - y0) / stride);
      const s = sum[y1 + x1] - sum[y1 + x0] - sum[y0 + x1] + sum[y0 + x0];
      const s2 = sq[y1 + x1] - sq[y1 + x0] - sq[y0 + x1] + sq[y0 + x0];
      out[y * width + x] = Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2));
    }
  }
  return out;
}

export function contrastHeatmap(px: Pixels, radius = 3): Pixels {
  return paintMap(localContrast(px, radius).map((v) => v / 0.35), px.width, px.height);
}
