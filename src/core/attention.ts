import { chroma, deltaE, rgbToLab, type Lab } from './color';
import { lightnessMap, meanStd } from './luminance';
import { clamp, type Pixels } from './pixels';

/** The few things you can take in about an image at scroll speed. */
export interface Signature {
  /** Average Lab colour. */
  color: Lab;
  /** Spread of lightness, 0..0.5. */
  contrast: number;
  /** Average colourfulness, in Lab chroma units. */
  vividness: number;
}

export function signatureOf(px: Pixels): Signature {
  const sum = [0, 0, 0];
  let vivid = 0;
  let n = 0;
  const step = Math.max(1, Math.floor((px.width * px.height) / 4000));
  for (let p = 0; p < px.width * px.height; p += step) {
    const i = p * 4;
    const lab = rgbToLab([px.data[i], px.data[i + 1], px.data[i + 2]]);
    for (let c = 0; c < 3; c++) sum[c] += lab[c];
    vivid += chroma(lab);
    n++;
  }
  return {
    color: [sum[0] / n, sum[1] / n, sum[2] / n],
    contrast: meanStd(lightnessMap(px)).std,
    vividness: vivid / n,
  };
}

export interface StandOut {
  /** 0 (blends in) to 100 (nothing nearby looks like it). */
  score: number;
  /** Each part runs 0..1. 0.5 on contrast and vividness means level with the neighbours. */
  parts: { color: number; contrast: number; vividness: number };
}

/** A Lab distance of this much between average colours is as separate as a feed gets. */
const FULL_SEPARATION = 45;

/** 0.5 when equal, reaching 1 once `mine` is twice the surrounding level. */
function against(mine: number, around: number): number {
  return clamp(mine / Math.max(around, 1e-3) / 2, 0, 1);
}

/**
 * How much a card differs from the ones around it. Half of the score is colour separation from
 * the closest-looking neighbours, the rest is contrast and vividness relative to all of them.
 * This is a heuristic for comparing drafts, not a click-through prediction.
 */
export function standOut(card: Signature, neighbours: readonly Signature[]): StandOut {
  if (neighbours.length === 0) return { score: 0, parts: { color: 0, contrast: 0, vividness: 0 } };
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  const distances = neighbours.map((n) => deltaE(card.color, n.color)).sort((a, b) => a - b);
  const parts = {
    color: clamp(mean(distances.slice(0, 3)) / FULL_SEPARATION, 0, 1),
    contrast: against(card.contrast, mean(neighbours.map((n) => n.contrast))),
    vividness: against(card.vividness, mean(neighbours.map((n) => n.vividness))),
  };
  return { score: Math.round(100 * (0.5 * parts.color + 0.25 * parts.contrast + 0.25 * parts.vividness)), parts };
}
