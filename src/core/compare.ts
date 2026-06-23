import type { Rect } from './geometry';
import { clamp } from './pixels';

export interface Size {
  width: number;
  height: number;
}

export interface View {
  /** CSS pixels per image pixel. 1 is 100%. */
  zoom: number;
  /** Image point at the centre of the stage, 0..1. */
  cx: number;
  cy: number;
}

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 6;

/** Largest zoom that shows the whole image. */
export function fitZoom(stage: Size, image: Size): number {
  return Math.min(stage.width / image.width, stage.height / image.height);
}

/** Keep the image covering the stage where it can, and centred where it cannot. */
export function clampView(view: View, stage: Size, image: Size): View {
  const zoom = clamp(view.zoom, MIN_ZOOM, MAX_ZOOM);
  const axis = (centre: number, stageLength: number, imageLength: number) => {
    const half = stageLength / (2 * imageLength * zoom);
    return half >= 0.5 ? 0.5 : clamp(centre, half, 1 - half);
  };
  return {
    zoom,
    cx: axis(view.cx, stage.width, image.width),
    cy: axis(view.cy, stage.height, image.height),
  };
}

/** Where the image lands on the stage, in CSS pixels. */
export function imageBox(view: View, stage: Size, image: Size): Rect {
  const w = image.width * view.zoom;
  const h = image.height * view.zoom;
  return { x: stage.width / 2 - view.cx * w, y: stage.height / 2 - view.cy * h, w, h };
}

/** Change zoom while the image point under the cursor stays put. */
export function zoomAt(view: View, stage: Size, image: Size, point: { x: number; y: number }, zoom: number): View {
  const next = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
  const box = imageBox(view, stage, image);
  const ix = (point.x - box.x) / box.w;
  const iy = (point.y - box.y) / box.h;
  return clampView(
    {
      zoom: next,
      cx: ix - (point.x - stage.width / 2) / (image.width * next),
      cy: iy - (point.y - stage.height / 2) / (image.height * next),
    },
    stage,
    image,
  );
}

export function panBy(view: View, stage: Size, image: Size, dx: number, dy: number): View {
  return clampView(
    { ...view, cx: view.cx - dx / (image.width * view.zoom), cy: view.cy - dy / (image.height * view.zoom) },
    stage,
    image,
  );
}

/**
 * Position of the divider inside the image, 0..1. The divider is stored relative to the stage,
 * so it stays under the pointer while the image moves beneath it.
 */
export function dividerInImage(divider: number, stage: Size, box: Rect): number {
  return clamp((divider * stage.width - box.x) / box.w, 0, 1);
}
