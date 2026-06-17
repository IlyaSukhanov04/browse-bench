import { contrastFromLuminance, wcagGrade, type WcagGrade } from './color';
import type { Rect } from './geometry';
import { lightnessMap, luminanceMap } from './luminance';
import { clamp, type Pixels } from './pixels';

const BINS = 64;

/** Threshold in 0..1 that best splits values into a dark and a light group (Otsu's method). */
export function otsuThreshold(values: ArrayLike<number>): number {
  const hist = new Float64Array(BINS);
  for (let i = 0; i < values.length; i++) hist[Math.min(BINS - 1, Math.floor(clamp(values[i], 0, 1) * BINS))]++;
  let total = 0;
  for (let b = 0; b < BINS; b++) total += b * hist[b];
  let seen = 0;
  let seenSum = 0;
  let best = -1;
  let first = 0;
  let last = 0;
  for (let b = 0; b < BINS - 1; b++) {
    seen += hist[b];
    seenSum += b * hist[b];
    const rest = values.length - seen;
    if (seen === 0 || rest === 0) continue;
    const between = seen * rest * (seenSum / seen - (total - seenSum) / rest) ** 2;
    if (between > best * (1 + 1e-9)) {
      best = between;
      first = b;
      last = b;
    } else if (Math.abs(between - best) <= best * 1e-9) {
      last = b;
    }
  }
  // An empty gap between the groups gives a run of equal scores. Split it in the middle.
  return ((first + last) / 2 + 1) / BINS;
}

export interface TextContrast {
  ratio: number;
  grade: WcagGrade;
  /** Share of the region taken by the smaller of the two tones. Text usually sits between 0.1 and 0.5. */
  inkShare: number;
}

function median(values: number[]): number {
  values.sort((a, b) => a - b);
  return values[values.length >> 1] ?? 0;
}

interface Tones {
  ratio: number;
  /** Share of pixels in the smaller group. */
  minority: number;
}

function splitTones(lum: Float32Array, light: Float32Array, picked: number[]): Tones {
  const cut = otsuThreshold(picked.map((p) => light[p]));
  const dark = picked.filter((p) => light[p] < cut).map((p) => lum[p]);
  const bright = picked.filter((p) => light[p] >= cut).map((p) => lum[p]);
  if (dark.length === 0 || bright.length === 0) return { ratio: 1, minority: 0 };
  return {
    ratio: contrastFromLuminance(median(bright), median(dark)),
    minority: Math.min(dark.length, bright.length) / picked.length,
  };
}

const TILES_X = 5;
const TILES_Y = 3;

/**
 * Contrast between lettering and what is directly behind it. The region is measured in tiles and
 * the middle result wins, so a backdrop that changes under the headline does not inflate the score.
 */
export function measureTextContrast(px: Pixels, region: Rect): TextContrast {
  const x0 = clamp(Math.floor(region.x * px.width), 0, px.width - 1);
  const y0 = clamp(Math.floor(region.y * px.height), 0, px.height - 1);
  const x1 = clamp(Math.ceil((region.x + region.w) * px.width), x0 + 1, px.width);
  const y1 = clamp(Math.ceil((region.y + region.h) * px.height), y0 + 1, px.height);

  const lum = luminanceMap(px);
  const light = lightnessMap(px);
  const all: number[] = [];
  const tiles: number[][] = Array.from({ length: TILES_X * TILES_Y }, () => []);
  for (let y = y0; y < y1; y++) {
    const row = Math.floor(((y - y0) / (y1 - y0)) * TILES_Y) * TILES_X;
    for (let x = x0; x < x1; x++) {
      const p = y * px.width + x;
      all.push(p);
      tiles[row + Math.floor(((x - x0) / (x1 - x0)) * TILES_X)].push(p);
    }
  }

  const whole = splitTones(lum, light, all);
  const local = tiles
    .filter((t) => t.length >= 12)
    .map((t) => splitTones(lum, light, t))
    // Tiles that are nearly one tone hold no lettering.
    .filter((t) => t.minority >= 0.08)
    .map((t) => t.ratio);
  const ratio = local.length > 0 ? median(local) : whole.ratio;
  return { ratio, grade: wcagGrade(ratio), inkShare: whole.minority };
}

const WINDOW_W = [0.28, 0.4, 0.52, 0.66];
const WINDOW_H = [0.16, 0.24, 0.34, 0.46];
/** Smallest lightness step that counts as the side of a letter. Low, so faint headlines are found too. */
const FAINT_EDGE = 0.045;
const HARD_EDGE = 0.25;

/**
 * Guess where the headline is. Lettering packs many hard vertical strokes into a small area,
 * so this looks for the window with the densest horizontal steps, counting hard ones for more.
 */
export function findTextRegion(px: Pixels): Rect | null {
  const { width, height } = px;
  const light = lightnessMap(px);
  const stride = width + 1;
  const table = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      const step = x > 0 ? Math.abs(light[y * width + x] - light[y * width + x - 1]) : 0;
      if (step > FAINT_EDGE) row += 0.35 + 0.65 * Math.min(1, step / HARD_EDGE);
      table[(y + 1) * stride + x + 1] = table[y * stride + x + 1] + row;
    }
  }

  let best: Rect | null = null;
  let bestScore = 0;
  for (const fw of WINDOW_W) {
    for (const fh of WINDOW_H) {
      const w = Math.round(fw * width);
      const h = Math.round(fh * height);
      const stepX = Math.max(1, Math.round(width * 0.02));
      const stepY = Math.max(1, Math.round(height * 0.03));
      for (let y = 0; y + h <= height; y += stepY) {
        for (let x = 0; x + w <= width; x += stepX) {
          const hits =
            table[(y + h) * stride + x + w] -
            table[(y + h) * stride + x] -
            table[y * stride + x + w] +
            table[y * stride + x];
          const density = hits / (w * h);
          if (density < 0.02) continue;
          // Favour bigger windows a little, so a whole headline beats its busiest letter.
          const score = density * (fw * fh) ** 0.45;
          if (score > bestScore) {
            bestScore = score;
            best = { x: x / width, y: y / height, w: w / width, h: h / height };
          }
        }
      }
    }
  }
  return best;
}
