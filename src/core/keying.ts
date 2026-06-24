import { blurPlane } from './blur';
import { chroma, rgbToLab, type Lab, type RGB } from './color';
import { clamp, clonePixels, smoothstep, type Pixels } from './pixels';

export interface KeyGuess {
  color: RGB;
  /** Share of the image border in this colour. Near 1 means a clean studio backdrop. */
  share: number;
}

/** Most common colour around the border, or null when the border is already transparent. */
export function detectKeyColor(px: Pixels): KeyGuess | null {
  const { width, height, data } = px;
  const ring = Math.max(1, Math.round(Math.min(width, height) * 0.02));
  const bins = new Map<number, { n: number; sum: [number, number, number] }>();
  let total = 0;
  let clear = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // The bottom edge is left out because that is where a subject usually touches the frame.
      if (x >= ring && x < width - ring && y >= ring) continue;
      const i = (y * width + x) * 4;
      total++;
      if (data[i + 3] < 128) {
        clear++;
        continue;
      }
      const id = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
      let bin = bins.get(id);
      if (!bin) bins.set(id, (bin = { n: 0, sum: [0, 0, 0] }));
      bin.n++;
      for (let c = 0; c < 3; c++) bin.sum[c] += data[i + c];
    }
  }
  if (clear > total / 2 || bins.size === 0) return null;
  const top = [...bins.values()].reduce((a, b) => (b.n > a.n ? b : a));
  return {
    color: [
      Math.round(top.sum[0] / top.n),
      Math.round(top.sum[1] / top.n),
      Math.round(top.sum[2] / top.n),
    ],
    share: top.n / total,
  };
}

const VIVID = 30;

/** Whether a colour is saturated enough to be a studio screen rather than a wall. */
export function isScreen(color: RGB): boolean {
  return chroma(rgbToLab(color)) >= VIVID;
}

/**
 * Distance from the key. Vivid screens are matched mostly by hue, so shadows on them still go.
 * White and grey walls are matched more strictly, because skin and clothes come much closer to them.
 */
function keyDistance(lab: Lab, key: Lab, vivid: boolean): number {
  const [l, a, b] = [lab[0] - key[0], lab[1] - key[1], lab[2] - key[2]];
  return vivid ? Math.hypot(l * 0.3, a, b) : Math.hypot(l, a, b) * 1.8;
}

export interface KeyOptions {
  key: RGB;
  /** Lab distance that still counts as background. */
  tolerance: number;
  /** Width of the fade from background to subject, in Lab distance. */
  softness: number;
  /**
   * `connected` only clears background that touches the border, so a white shirt survives a
   * white wall. `everywhere` clears every match, including gaps between arms and hair.
   */
  reach: 'connected' | 'everywhere';
  /** How strongly to remove the key's tint from the subject, 0..1. */
  despill: number;
}

/** Make the background transparent. Returns a new image. */
export function removeBackground(px: Pixels, options: KeyOptions): Pixels {
  const { width, height } = px;
  const out = clonePixels(px);
  const key = rgbToLab(options.key);
  const vivid = isScreen(options.key);
  const limit = options.tolerance + options.softness;
  const distance = new Float32Array(width * height);
  for (let p = 0, i = 0; p < distance.length; p++, i += 4) {
    distance[p] = keyDistance(rgbToLab([px.data[i], px.data[i + 1], px.data[i + 2]]), key, vivid);
  }

  let reached: Uint8Array | null = null;
  if (options.reach === 'connected') {
    reached = new Uint8Array(distance.length);
    const queue: number[] = [];
    const visit = (p: number) => {
      if (reached![p] || distance[p] >= limit) return;
      reached![p] = 1;
      queue.push(p);
    };
    for (let x = 0; x < width; x++) {
      visit(x);
      visit((height - 1) * width + x);
    }
    for (let y = 0; y < height; y++) {
      visit(y * width);
      visit(y * width + width - 1);
    }
    while (queue.length > 0) {
      const p = queue.pop()!;
      const x = p % width;
      if (x > 0) visit(p - 1);
      if (x < width - 1) visit(p + 1);
      if (p >= width) visit(p - width);
      if (p < distance.length - width) visit(p + width);
    }
  }

  // Despill works on the key's strongest channel, which only means something for vivid screens.
  const strongest = options.key.indexOf(Math.max(...options.key));
  for (let p = 0, i = 0; p < distance.length; p++, i += 4) {
    if (!reached || reached[p]) {
      out.data[i + 3] = px.data[i + 3] * smoothstep(options.tolerance, limit, distance[p]);
    }
    if (vivid && options.despill > 0) {
      const others = Math.max(px.data[i + ((strongest + 1) % 3)], px.data[i + ((strongest + 2) % 3)]);
      const excess = px.data[i + strongest] - others;
      if (excess > 0) out.data[i + strongest] = px.data[i + strongest] - excess * options.despill;
    }
  }
  return out;
}

export function alphaPlane(px: Pixels): Float32Array {
  const plane = new Float32Array(px.width * px.height);
  for (let p = 0; p < plane.length; p++) plane[p] = px.data[p * 4 + 3] / 255;
  return plane;
}

/** Soften the cut-out's edge inwards, so no background fringe is brought back in. */
export function featherEdge(px: Pixels, radius: number): Pixels {
  if (radius <= 0) return px;
  const out = clonePixels(px);
  const soft = blurPlane(alphaPlane(px), px.width, px.height, radius / 2);
  for (let p = 0; p < soft.length; p++) {
    const a = clamp((soft[p] - 0.5) * 2, 0, 1) * 255;
    if (a < out.data[p * 4 + 3]) out.data[p * 4 + 3] = a;
  }
  return out;
}

/** Crop to the visible part of a cut-out. Returns the input when nothing is visible. */
export function trimTransparent(px: Pixels, threshold = 16): Pixels {
  let x0 = px.width;
  let y0 = px.height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < px.height; y++) {
    for (let x = 0; x < px.width; x++) {
      if (px.data[(y * px.width + x) * 4 + 3] < threshold) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0 || (x0 === 0 && y0 === 0 && x1 === px.width - 1 && y1 === px.height - 1)) return px;
  const width = x1 - x0 + 1;
  const height = y1 - y0 + 1;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    const from = ((y0 + y) * px.width + x0) * 4;
    data.set(px.data.subarray(from, from + width * 4), y * width * 4);
  }
  return { width, height, data };
}
