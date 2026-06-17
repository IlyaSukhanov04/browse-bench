import type { OverlayId } from '../core/safeZones';

export type MapLens = 'off' | 'luminance' | 'contrast';

export interface Lenses {
  /** Blur radius over the whole feed, in CSS pixels. */
  squint: number;
  map: MapLens;
  overlays: Record<OverlayId, boolean>;
}

export const NO_LENSES: Lenses = {
  squint: 0,
  map: 'off',
  overlays: { timestamp: false, reels: false, shorts: false },
};

export const OVERLAY_IDS: readonly OverlayId[] = ['timestamp', 'reels', 'shorts'];
