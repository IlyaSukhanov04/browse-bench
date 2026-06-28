import { readableInk, toHex, type RGB } from '../core/color';
import type { Rect } from '../core/geometry';
import type { PaletteRoles } from '../core/palette';
import { clamp, type Pixels } from '../core/pixels';
import { makeCanvas } from '../lib/canvas';
import type { HeadlineSettings, RemixSettings } from './settings';

const FONT: Record<HeadlineSettings['font'], string> = {
  condensed: '400 100px Anton',
  wide: 'expanded 900 100px "Archivo Variable"',
};

/** The colour the headline uses: the picked one, or the best fit for its style. */
function headlineColor(settings: HeadlineSettings, roles: PaletteRoles, backdrop: RemixSettings['backdrop']): RGB {
  if (settings.color) return settings.color;
  if (settings.style === 'outline') return [255, 255, 255];
  // A split backdrop shows the accent on its right half.
  const onAccent = backdrop === 'split' && settings.x > 0.5;
  if (settings.style === 'plate') return onAccent ? roles.base : roles.accent;
  return readableInk(onAccent ? roles.accent : roles.base);
}

export interface HeadlineLayer {
  pixels: Pixels;
  /** Area the lettering covers, 0..1 of the frame. */
  bounds: Rect;
}

export function drawHeadline(
  settings: HeadlineSettings,
  roles: PaletteRoles,
  backdrop: RemixSettings['backdrop'],
  width: number,
  height: number,
): HeadlineLayer | null {
  const lines = settings.text
    .toUpperCase()
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;

  const [, ctx] = makeCanvas(width, height);
  const size = settings.size * height;
  const color = headlineColor(settings, roles, backdrop);
  const contrast = readableInk(color);
  const leading = size * 1.08;

  ctx.translate(settings.x * width, settings.y * height);
  ctx.rotate((settings.tilt * Math.PI) / 180);
  ctx.font = FONT[settings.font].replace('100px', `${size}px`);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';

  const widths = lines.map((l) => ctx.measureText(l).width);
  // Place by the capitals themselves, so the block is centred by eye whatever the font's metrics.
  const caps = ctx.measureText('H').actualBoundingBoxAscent;
  const top = -((lines.length - 1) * leading + caps) / 2;
  const baseline = (i: number) => top + caps + i * leading;

  if (settings.style === 'plate') {
    ctx.fillStyle = toHex(color);
    const pad = size * 0.1;
    lines.forEach((_, i) => {
      ctx.fillRect(-widths[i] / 2 - pad * 1.4, baseline(i) - caps - pad, widths[i] + pad * 2.8, caps + pad * 2);
    });
    ctx.fillStyle = toHex(contrast);
  } else {
    if (settings.style === 'outline') {
      ctx.strokeStyle = toHex(contrast);
      ctx.lineWidth = size * 0.17;
      lines.forEach((l, i) => ctx.strokeText(l, 0, baseline(i)));
    }
    ctx.fillStyle = toHex(color);
  }
  lines.forEach((l, i) => ctx.fillText(l, 0, baseline(i)));

  const w = Math.max(...widths) / width;
  const h = ((lines.length - 1) * leading + caps) / height;
  const x = clamp(settings.x - w / 2, 0, 0.98);
  const y = clamp(settings.y - h / 2, 0, 0.98);
  return {
    pixels: ctx.getImageData(0, 0, width, height),
    bounds: { x, y, w: Math.min(w, 1 - x), h: Math.min(h, 1 - y) },
  };
}
