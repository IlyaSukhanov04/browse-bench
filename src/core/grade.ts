import { blurPlane } from './blur';
import { labToRgb, rgbToLab } from './color';
import { clamp, clonePixels, type Pixels } from './pixels';

export interface ColorStats {
  mean: [number, number, number];
  std: [number, number, number];
}

const SAMPLES = 20_000;

/** Mean and spread of an image in Lab. Transparent pixels are ignored. */
export function colorStats(px: Pixels): ColorStats {
  const total = px.width * px.height;
  const step = Math.max(1, Math.floor(total / SAMPLES));
  const sum = [0, 0, 0];
  const sq = [0, 0, 0];
  let n = 0;
  for (let p = 0; p < total; p += step) {
    const i = p * 4;
    if (px.data[i + 3] < 128) continue;
    const lab = rgbToLab([px.data[i], px.data[i + 1], px.data[i + 2]]);
    for (let c = 0; c < 3; c++) {
      sum[c] += lab[c];
      sq[c] += lab[c] ** 2;
    }
    n++;
  }
  if (n === 0) return { mean: [50, 0, 0], std: [0, 0, 0] };
  const mean = sum.map((s) => s / n) as [number, number, number];
  const std = sq.map((s, c) => Math.sqrt(Math.max(0, s / n - mean[c] ** 2))) as [number, number, number];
  return { mean, std };
}

// Limits that keep faces looking like faces when the reference is extreme.
const MAX_LIGHT_SHIFT = 14;
const MAX_COLOR_SHIFT = 16;
const MIN_GAIN = 0.75;
const MAX_GAIN = 1.45;

/**
 * Move an image towards the lighting and colour cast of a reference (Reinhard transfer in Lab).
 * Strength 0 changes nothing, 1 applies the full, limited shift.
 */
export function harmonize(px: Pixels, reference: ColorStats, strength: number): Pixels {
  if (strength <= 0) return px;
  const own = colorStats(px);
  const gain = own.std.map((s, c) => (s < 0.5 ? 1 : clamp(reference.std[c] / s, MIN_GAIN, MAX_GAIN)));
  const shift = own.mean.map((m, c) => {
    const limit = c === 0 ? MAX_LIGHT_SHIFT : MAX_COLOR_SHIFT;
    return clamp(reference.mean[c] - m, -limit, limit);
  });
  const out = clonePixels(px);
  for (let i = 0; i < px.data.length; i += 4) {
    if (px.data[i + 3] === 0) continue;
    const lab = rgbToLab([px.data[i], px.data[i + 1], px.data[i + 2]]);
    const moved = lab.map((v, c) => {
      const target = (v - own.mean[c]) * gain[c] + own.mean[c] + shift[c];
      return v + (target - v) * strength;
    }) as [number, number, number];
    const [r, g, b] = labToRgb(moved);
    out.data[i] = r;
    out.data[i + 1] = g;
    out.data[i + 2] = b;
  }
  return out;
}

/** Unsharp mask on brightness only, so edges get crisper without coloured fringes. */
export function sharpen(px: Pixels, amount: number, radius: number): Pixels {
  if (amount <= 0) return px;
  const total = px.width * px.height;
  const luma = new Float32Array(total);
  for (let p = 0, i = 0; p < total; p++, i += 4) {
    luma[p] = 0.299 * px.data[i] + 0.587 * px.data[i + 1] + 0.114 * px.data[i + 2];
  }
  const soft = blurPlane(luma, px.width, px.height, radius);
  const out = clonePixels(px);
  for (let p = 0, i = 0; p < total; p++, i += 4) {
    const boost = (luma[p] - soft[p]) * amount;
    out.data[i] = px.data[i] + boost;
    out.data[i + 1] = px.data[i + 1] + boost;
    out.data[i + 2] = px.data[i + 2] + boost;
  }
  return out;
}
