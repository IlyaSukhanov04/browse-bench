import { chroma, contrastRatio, deltaE, mixRgb, rgbToLab, type Lab, type RGB } from './color';
import type { Pixels } from './pixels';

export interface Swatch {
  rgb: RGB;
  /** Share of the image this colour stands for, 0..1. */
  share: number;
}

interface Bucket {
  points: number[][];
  channel: number;
  range: number;
}

function bucket(points: number[][]): Bucket {
  let channel = 0;
  let range = -1;
  for (let c = 0; c < 3; c++) {
    let min = 255;
    let max = 0;
    for (const p of points) {
      if (p[c] < min) min = p[c];
      if (p[c] > max) max = p[c];
    }
    if (max - min > range) {
      range = max - min;
      channel = c;
    }
  }
  return { points, channel, range };
}

function average(points: number[][]): RGB {
  const sum = [0, 0, 0];
  for (const p of points) for (let c = 0; c < 3; c++) sum[c] += p[c];
  return [sum[0] / points.length, sum[1] / points.length, sum[2] / points.length];
}

const MAX_SAMPLES = 12_000;
const MERGE_DISTANCE = 14;

/**
 * Dominant colours, largest share first. Median cut finds the candidates, then any two that
 * look alike are merged so a gradient does not take up every slot. Transparent pixels are skipped.
 */
export function extractPalette(px: Pixels, size = 6): Swatch[] {
  const total = px.width * px.height;
  const step = Math.max(1, Math.floor(total / MAX_SAMPLES));
  const points: number[][] = [];
  for (let p = 0; p < total; p += step) {
    const i = p * 4;
    if (px.data[i + 3] < 128) continue;
    points.push([px.data[i], px.data[i + 1], px.data[i + 2]]);
  }
  if (points.length === 0) return [];

  const buckets = [bucket(points)];
  while (buckets.length < size * 3) {
    // Splitting by range times population finds small vivid accents without chasing noise.
    let at = -1;
    let best = 0;
    buckets.forEach((b, i) => {
      const score = b.range * Math.sqrt(b.points.length);
      if (b.range > 8 && b.points.length > 1 && score > best) {
        best = score;
        at = i;
      }
    });
    if (at < 0) break;
    const { points: pts, channel } = buckets[at];
    pts.sort((a, b) => a[channel] - b[channel]);
    // Cut at the widest gap near the middle, falling back to the median on smooth data.
    let cut = pts.length >> 1;
    let gap = 12;
    for (let i = Math.max(1, Math.floor(pts.length * 0.02)); i < Math.ceil(pts.length * 0.98); i++) {
      const g = pts[i][channel] - pts[i - 1][channel];
      if (g > gap) {
        gap = g;
        cut = i;
      }
    }
    buckets.splice(at, 1, bucket(pts.slice(0, cut)), bucket(pts.slice(cut)));
  }

  const merged: { rgb: RGB; lab: Lab; n: number }[] = [];
  for (const b of buckets.sort((x, y) => y.points.length - x.points.length)) {
    const rgb = average(b.points);
    const lab = rgbToLab(rgb);
    const n = b.points.length;
    const twin = merged.find((m) => deltaE(m.lab, lab) < MERGE_DISTANCE);
    if (twin) {
      const t = n / (twin.n + n);
      twin.rgb = [0, 1, 2].map((c) => twin.rgb[c] + (rgb[c] - twin.rgb[c]) * t) as unknown as RGB;
      twin.lab = rgbToLab(twin.rgb);
      twin.n += n;
    } else {
      merged.push({ rgb, lab, n });
    }
  }
  return merged
    .sort((a, b) => b.n - a.n)
    .slice(0, size)
    .map(({ rgb, n }) => ({
      rgb: [Math.round(rgb[0]), Math.round(rgb[1]), Math.round(rgb[2])],
      share: n / points.length,
    }));
}

export interface PaletteRoles {
  base: RGB;
  accent: RGB;
  dark: RGB;
  light: RGB;
}

/** Assign jobs to a palette: what fills the backdrop, what pops, and the two ends for text. */
export function paletteRoles(palette: readonly Swatch[]): PaletteRoles {
  const list = palette.length > 0 ? palette : [{ rgb: [60, 64, 70] as RGB, share: 1 }];
  const withLab = list.map((s) => ({ ...s, lab: rgbToLab(s.rgb) }));
  const base = withLab[0];
  const accent = withLab.reduce((best, s) => {
    const score = (x: typeof s) => chroma(x.lab) + 0.6 * deltaE(x.lab, base.lab);
    return score(s) > score(best) ? s : best;
  });
  const byLight = [...withLab].sort((a, b) => a.lab[0] - b.lab[0]);
  const darkest = byLight[0];
  const lightest = byLight[byLight.length - 1];
  return {
    base: base.rgb,
    accent: accent.rgb,
    dark: darkest.lab[0] < 35 ? darkest.rgb : [16, 18, 24],
    light: lightest.lab[0] > 75 ? lightest.rgb : [255, 255, 255],
  };
}

/** Lift a colour until it is bright enough to work as a light source. */
export function asLight(color: RGB): RGB {
  let lit = color;
  for (let t = 0.1; rgbToLab(lit)[0] < 65 && t <= 1; t += 0.1) lit = mixRgb(color, [255, 255, 255], t);
  return lit;
}

/** Highest contrast ratio between two colours that both cover a visible area. */
export function paletteContrast(palette: readonly Swatch[], minShare = 0.03): number {
  const big = palette.filter((s) => s.share >= minShare);
  let best = 1;
  big.forEach((a, i) => big.slice(i + 1).forEach((b) => (best = Math.max(best, contrastRatio(a.rgb, b.rgb)))));
  return best;
}
