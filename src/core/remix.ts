import { blurPlane } from './blur';
import { mixRgb, type RGB } from './color';
import { sharpen } from './grade';
import { alphaPlane } from './keying';
import type { PaletteRoles } from './palette';
import { clamp, clonePixels, createPixels, smoothstep, type Pixels } from './pixels';

/** Sizes in remix settings are given for a frame this wide and scaled to the real one. */
export const REFERENCE_WIDTH = 1280;

export type BackdropStyle = 'glow' | 'burst' | 'split' | 'fade';

/** Paint a fresh backdrop from palette roles. Only colours are reused, never the reference image itself. */
export function paintBackdrop(style: BackdropStyle, roles: PaletteRoles, width: number, height: number): Pixels {
  const out = createPixels(width, height);
  const { base, accent, dark } = roles;
  const deep = mixRgb(base, dark, 0.75);
  const bright = mixRgb(base, [255, 255, 255], 0.35);
  const cx = 0.5 * width;
  const cy = 0.5 * height;
  const reach = Math.hypot(cx, cy);
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      const d = Math.hypot(x - cx, y - cy) / reach;
      let color: RGB;
      if (style === 'glow') {
        color = d < 0.45 ? mixRgb(bright, base, d / 0.45) : mixRgb(base, deep, smoothstep(0.45, 1, d));
      } else if (style === 'fade') {
        color = mixRgb(mixRgb(base, accent, 0.25), deep, y / height);
      } else if (style === 'split') {
        // Signed distance from the diagonal in pixels gives a clean, anti-aliased seam.
        const seam = x - width * (0.56 - (0.12 * y) / height);
        const half = width * 0.004;
        const side = mixRgb(base, accent, clamp(seam + 0.5, 0, 1));
        color = mixRgb([255, 255, 255], side, clamp(Math.abs(seam) - half + 0.5, 0, 1));
      } else {
        const rays = 14;
        const turn = (Math.atan2(y - cy, x - cx) / (Math.PI * 2) + 1) * rays;
        const phase = turn - Math.floor(turn);
        // Blend over about one pixel so the rays do not look jagged.
        const px = rays / (Math.PI * 2 * Math.max(1, Math.hypot(x - cx, y - cy)));
        const ray = clamp((0.25 - Math.abs(phase - 0.5)) / px + 0.5, 0, 1);
        color = mixRgb(mixRgb(base, accent, 0.22 * ray), bright, 0.8 * (1 - smoothstep(0, 0.6, d)));
      }
      out.data[i] = color[0];
      out.data[i + 1] = color[1];
      out.data[i + 2] = color[2];
      out.data[i + 3] = 255;
    }
  }
  return out;
}

/** Average 2x2 blocks with premultiplied alpha, so transparent colours never bleed in. */
function halve(px: Pixels): Pixels {
  const width = Math.max(1, px.width >> 1);
  const height = Math.max(1, px.height >> 1);
  const out = createPixels(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const i = (Math.min(px.height - 1, y * 2 + dy) * px.width + Math.min(px.width - 1, x * 2 + dx)) * 4;
        const alpha = px.data[i + 3];
        r += px.data[i] * alpha;
        g += px.data[i + 1] * alpha;
        b += px.data[i + 2] * alpha;
        a += alpha;
      }
      if (a > 0) out.data.set([r / a, g / a, b / a, a / 4], (y * width + x) * 4);
    }
  }
  return out;
}

export interface Placement {
  /** Horizontal centre of the subject, 0..1 of the frame. */
  x: number;
  /** Bottom edge of the subject, 0..1 of the frame. 1 stands it on the lower edge. */
  y: number;
  /** Subject height as a share of the frame height. */
  scale: number;
  flip?: boolean;
}

/** Draw a cut-out into an otherwise transparent frame. */
export function placeSubject(subject: Pixels, width: number, height: number, placement: Placement): Pixels {
  const out = createPixels(width, height);
  const h = placement.scale * height;
  const w = (h * subject.width) / subject.height;
  if (h < 1 || w < 1) return out;
  let src = subject;
  while (src.height > h * 2 && src.width > 1 && src.height > 1) src = halve(src);

  const left = placement.x * width - w / 2;
  const top = placement.y * height - h;
  const { data: from } = src;
  for (let y = Math.max(0, Math.floor(top)); y < Math.min(height, Math.ceil(top + h)); y++) {
    const v = ((y + 0.5 - top) / h) * src.height - 0.5;
    if (v < -0.5 || v > src.height - 0.5) continue;
    const y0 = clamp(Math.floor(v), 0, src.height - 1);
    const y1 = Math.min(src.height - 1, y0 + 1);
    const fy = clamp(v - y0, 0, 1);
    for (let x = Math.max(0, Math.floor(left)); x < Math.min(width, Math.ceil(left + w)); x++) {
      let u = ((x + 0.5 - left) / w) * src.width - 0.5;
      if (u < -0.5 || u > src.width - 0.5) continue;
      if (placement.flip) u = src.width - 1 - u;
      const x0 = clamp(Math.floor(u), 0, src.width - 1);
      const x1 = Math.min(src.width - 1, x0 + 1);
      const fx = clamp(u - x0, 0, 1);
      const a = (y0 * src.width + x0) * 4;
      const b = (y0 * src.width + x1) * 4;
      const c = (y1 * src.width + x0) * 4;
      const d = (y1 * src.width + x1) * 4;
      const wa = (1 - fx) * (1 - fy) * from[a + 3];
      const wb = fx * (1 - fy) * from[b + 3];
      const wc = (1 - fx) * fy * from[c + 3];
      const wd = fx * fy * from[d + 3];
      const alpha = wa + wb + wc + wd;
      if (alpha <= 0) continue;
      const o = (y * width + x) * 4;
      for (let k = 0; k < 3; k++) {
        out.data[o + k] = (from[a + k] * wa + from[b + k] * wb + from[c + k] * wc + from[d + k] * wd) / alpha;
      }
      out.data[o + 3] = alpha;
    }
  }
  return out;
}

/** Source-over onto an opaque base, in place. */
function drawOver(base: Pixels, top: Pixels): void {
  for (let i = 0; i < base.data.length; i += 4) {
    const a = top.data[i + 3] / 255;
    if (a === 0) continue;
    for (let c = 0; c < 3; c++) base.data[i + c] += (top.data[i + c] - base.data[i + c]) * a;
  }
}

/** Flat colour through a coverage plane, in place, with an optional pixel offset. */
function drawTint(base: Pixels, cover: Float32Array, color: RGB, strength: number, dx = 0, dy = 0): void {
  const { width, height, data } = base;
  for (let y = 0; y < height; y++) {
    // Clamping the row keeps a shadow whole where the subject runs off the frame.
    const sy = clamp(y - dy, 0, height - 1);
    for (let x = 0; x < width; x++) {
      const sx = clamp(x - dx, 0, width - 1);
      const a = clamp(cover[sy * width + sx] * strength, 0, 1);
      if (a === 0) continue;
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) data[i + c] += (color[c] - data[i + c]) * a;
    }
  }
}

export interface Shadow {
  /** 0..1 */
  opacity: number;
  blur: number;
  dx: number;
  dy: number;
}

export interface RimLight {
  color: RGB;
  /** 0..1 */
  strength: number;
  size: number;
}

export interface RemixInput {
  backdrop: Pixels;
  /** Transparent cut-out, already graded. */
  subject: Pixels | null;
  placement: Placement;
  shadow: Shadow;
  rim: RimLight;
  /** Transparent layer the size of the frame. */
  text: Pixels | null;
  textBehind: boolean;
  /** 0..2 */
  sharpness: number;
}

/** Light the inside edge of a cut-out, like a lamp placed behind it. */
export function addRimLight(layer: Pixels, rim: RimLight, unit: number): Pixels {
  const out = clonePixels(layer);
  const soft = blurPlane(alphaPlane(layer), layer.width, layer.height, rim.size * unit);
  for (let p = 0, i = 0; p < soft.length; p++, i += 4) {
    if (layer.data[i + 3] === 0) continue;
    const edge = clamp((1 - soft[p]) * 2, 0, 1) ** 1.5 * rim.strength;
    // Screen blending brightens without flattening the detail underneath.
    for (let c = 0; c < 3; c++) {
      const v = layer.data[i + c];
      out.data[i + c] = v + (255 - v) * (rim.color[c] / 255) * edge;
    }
  }
  return out;
}

/** Stack every layer into a finished, opaque frame. */
export function composeRemix(input: RemixInput): Pixels {
  const { backdrop, subject, placement, shadow, rim, text, textBehind, sharpness } = input;
  const { width, height } = backdrop;
  const unit = width / REFERENCE_WIDTH;
  let frame = clonePixels(backdrop);

  if (text && textBehind) drawOver(frame, text);
  if (subject) {
    let layer = placeSubject(subject, width, height, placement);
    const alpha = alphaPlane(layer);
    if (shadow.opacity > 0) {
      const soft = blurPlane(alpha, width, height, shadow.blur * unit);
      drawTint(frame, soft, [0, 0, 0], shadow.opacity, Math.round(shadow.dx * unit), Math.round(shadow.dy * unit));
    }
    if (rim.strength > 0) {
      drawTint(frame, blurPlane(alpha, width, height, rim.size * 1.6 * unit), rim.color, rim.strength * 0.8);
      layer = addRimLight(layer, rim, unit);
    }
    drawOver(frame, layer);
  }
  // Sharpen the picture but not the lettering, which would grow halos.
  frame = sharpen(frame, sharpness, 1.6 * unit);
  if (text && !textBehind) drawOver(frame, text);
  return frame;
}
