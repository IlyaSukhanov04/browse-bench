import { mixRgb, parseHex, toHex } from '../core/color';

/** Lighten (positive) or darken (negative) a hex colour by a share of the way to white or black. */
export function tint(hex: string, amount: number): string {
  return toHex(mixRgb(parseHex(hex), amount >= 0 ? [255, 255, 255] : [0, 0, 0], Math.abs(amount)));
}

export function fade(hex: string, alpha: number): string {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
