import { clamp } from './pixels';

export type RGB = readonly [number, number, number];
export type Lab = readonly [number, number, number];

const LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  LINEAR[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** 8-bit sRGB channel to linear light, 0..1. */
export function srgbToLinear(channel: number): number {
  return LINEAR[clamp(Math.round(channel), 0, 255)];
}

/** Linear light 0..1 to an sRGB channel, 0..255 (not rounded). */
export function linearToSrgb(linear: number): number {
  const l = clamp(linear, 0, 1);
  return 255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055);
}

/** WCAG 2.x relative luminance, 0 (black) to 1 (white). */
export function relativeLuminance([r, g, b]: RGB): number {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastFromLuminance(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** WCAG contrast ratio, 1 to 21. */
export function contrastRatio(a: RGB, b: RGB): number {
  return contrastFromLuminance(relativeLuminance(a), relativeLuminance(b));
}

export type WcagGrade = 'AAA' | 'AA' | 'Fail';

/** Thumbnail headlines count as large text, so that is the default threshold. */
export function wcagGrade(ratio: number, largeText = true): WcagGrade {
  if (ratio >= (largeText ? 4.5 : 7)) return 'AAA';
  if (ratio >= (largeText ? 3 : 4.5)) return 'AA';
  return 'Fail';
}

export function parseHex(hex: string): RGB {
  const raw = hex.trim().replace(/^#/, '');
  const full = raw.length === 3 ? [...raw].map((c) => c + c).join('') : raw;
  if (!/^[0-9a-f]{6}$/i.test(full)) throw new Error(`Not a hex colour: ${hex}`);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function toHex(rgb: RGB): string {
  return `#${rgb.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('')}`;
}

const WHITE_X = 0.95047;
const WHITE_Z = 1.08883;
const labF = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
const labInv = (t: number) => (t > 0.206893 ? t ** 3 : (t - 16 / 116) / 7.787);

/** sRGB to CIE Lab (D65). */
export function rgbToLab([r8, g8, b8]: RGB): Lab {
  const r = srgbToLinear(r8);
  const g = srgbToLinear(g8);
  const b = srgbToLinear(b8);
  const fx = labF((0.4124 * r + 0.3576 * g + 0.1805 * b) / WHITE_X);
  const fy = labF(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const fz = labF((0.0193 * r + 0.1192 * g + 0.9505 * b) / WHITE_Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function labToRgb([l, a, b]: Lab): RGB {
  const fy = (l + 16) / 116;
  const x = labInv(fy + a / 500) * WHITE_X;
  const y = labInv(fy);
  const z = labInv(fy - b / 200) * WHITE_Z;
  return [
    linearToSrgb(3.2406 * x - 1.5372 * y - 0.4986 * z),
    linearToSrgb(-0.9689 * x + 1.8758 * y + 0.0415 * z),
    linearToSrgb(0.0557 * x - 0.204 * y + 1.057 * z),
  ];
}

/** CIE76 colour difference. About 2 is just noticeable, 50+ is a different colour family. */
export function deltaE(a: Lab, b: Lab): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

export function chroma(lab: Lab): number {
  return Math.hypot(lab[1], lab[2]);
}

export function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Whichever of near-black or white reads better on the given background. */
export function readableInk(background: RGB): RGB {
  const dark: RGB = [15, 15, 15];
  const light: RGB = [255, 255, 255];
  return contrastRatio(background, dark) >= contrastRatio(background, light) ? dark : light;
}
