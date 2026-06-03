/** A rectangle in normalised coordinates: 0..1 across the image it belongs to. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const FULL: Rect = { x: 0, y: 0, w: 1, h: 1 };

export function area(r: Rect): number {
  return Math.max(0, r.w) * Math.max(0, r.h);
}

export function intersect(a: Rect, b: Rect): Rect | null {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const w = Math.min(a.x + a.w, b.x + b.w) - x;
  const h = Math.min(a.y + a.h, b.y + b.h) - y;
  return w > 1e-9 && h > 1e-9 ? { x, y, w, h } : null;
}

/** Share of `a` that is covered by `b`, 0..1. */
export function overlapShare(a: Rect, b: Rect): number {
  const hit = intersect(a, b);
  return hit && area(a) > 0 ? area(hit) / area(a) : 0;
}

/** Re-express a rect given inside `parent` in the coordinates `parent` itself uses. */
export function unproject(inner: Rect, parent: Rect): Rect {
  return {
    x: parent.x + inner.x * parent.w,
    y: parent.y + inner.y * parent.h,
    w: inner.w * parent.w,
    h: inner.h * parent.h,
  };
}

/** Clip `outer` to `visible` and express it relative to `visible`. Null when fully cropped away. */
export function project(outer: Rect, visible: Rect): Rect | null {
  const hit = intersect(outer, visible);
  if (!hit) return null;
  return {
    x: (hit.x - visible.x) / visible.w,
    y: (hit.y - visible.y) / visible.h,
    w: hit.w / visible.w,
    h: hit.h / visible.h,
  };
}
