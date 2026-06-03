import { area, overlapShare, unproject, type Rect } from './geometry';
import { clamp } from './pixels';

export type OverlayId = 'timestamp' | 'reels' | 'shorts';

export interface Zone {
  overlay: OverlayId;
  label: string;
  /** Position in the source image, normalised. */
  rect: Rect;
  /** `covered` sits under platform UI. `cropped` is not shown at all. `keep` is the visible frame. */
  kind: 'covered' | 'cropped' | 'keep';
}

export const RATIO = { wide: 16 / 9, cover: 3 / 4, tall: 9 / 16 } as const;

/**
 * The part of a source image that stays visible when it fills a frame of another aspect ratio.
 * `focus` slides the window along the axis being cropped: 0 is left/top, 1 is right/bottom.
 */
export function coverCrop(sourceAspect: number, frameAspect: number, focus = 0.5): Rect {
  const f = clamp(focus, 0, 1);
  if (sourceAspect > frameAspect) {
    const w = frameAspect / sourceAspect;
    return { x: (1 - w) * f, y: 0, w, h: 1 };
  }
  const h = sourceAspect / frameAspect;
  return { x: 0, y: (1 - h) * f, w: 1, h };
}

function croppedAway(visible: Rect, overlay: OverlayId): Zone[] {
  const strips: Rect[] = [
    { x: 0, y: 0, w: visible.x, h: 1 },
    { x: visible.x + visible.w, y: 0, w: 1 - visible.x - visible.w, h: 1 },
    { x: 0, y: 0, w: 1, h: visible.y },
    { x: 0, y: visible.y + visible.h, w: 1, h: 1 - visible.y - visible.h },
  ];
  return strips
    .filter((r) => area(r) > 1e-6)
    .map((rect) => ({ overlay, label: 'Cropped off', rect, kind: 'cropped' as const }));
}

// Fractions of the frame each piece of UI covers. Measured generously from the
// mobile apps, where the UI is largest relative to the image.
const TIMESTAMP: Rect = { x: 0.82, y: 0.85, w: 0.18, h: 0.15 };
const SHORTS_UI: ReadonlyArray<readonly [string, Rect]> = [
  ['Search and menu', { x: 0, y: 0, w: 1, h: 0.1 }],
  ['Action buttons', { x: 0.84, y: 0.42, w: 0.16, h: 0.38 }],
  ['Channel and caption', { x: 0, y: 0.8, w: 1, h: 0.2 }],
];

/** Zones for one overlay, positioned on a source image of the given aspect ratio. */
export function zonesFor(overlay: OverlayId, sourceAspect: number, focus = 0.5): Zone[] {
  if (overlay === 'timestamp') {
    const visible = coverCrop(sourceAspect, RATIO.wide, focus);
    return [{ overlay, label: 'Timestamp', rect: unproject(TIMESTAMP, visible), kind: 'covered' }];
  }
  const visible = coverCrop(sourceAspect, overlay === 'reels' ? RATIO.cover : RATIO.tall, focus);
  const keep: Zone = {
    overlay,
    label: overlay === 'reels' ? '3:4 cover' : '9:16 frame',
    rect: visible,
    kind: 'keep',
  };
  const covered: Zone[] =
    overlay === 'shorts'
      ? SHORTS_UI.map(([label, rect]) => ({ overlay, label, rect: unproject(rect, visible), kind: 'covered' }))
      : [];
  return [keep, ...covered, ...croppedAway(visible, overlay)];
}

export interface Conflict {
  zone: Zone;
  /** Share of the subject region lost to this zone. */
  share: number;
}

/** Zones that hide a noticeable part of the region, worst first. */
export function findConflicts(region: Rect, zones: readonly Zone[], minShare = 0.03): Conflict[] {
  return zones
    .filter((z) => z.kind !== 'keep')
    .map((zone) => ({ zone, share: overlapShare(region, zone.rect) }))
    .filter((c) => c.share >= minShare)
    .sort((a, b) => b.share - a.share);
}

/** Total share of the region that will not be seen, 0..1. */
export function hiddenShare(region: Rect, zones: readonly Zone[]): number {
  return clamp(
    findConflicts(region, zones, 0).reduce((sum, c) => sum + c.share, 0),
    0,
    1,
  );
}
