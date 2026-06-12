import { parseHex, relativeLuminance } from '../core/color';
import { seeded } from '../core/random';
import { drawPerson, type Person } from './person';
import { PROPS, type PropId } from './props';
import { fade, tint } from './tint';

type Ctx = CanvasRenderingContext2D;

export type Backdrop = 'burst' | 'glow' | 'split' | 'peaks' | 'room' | 'grid' | 'flat';

export interface Recipe {
  backdrop: Backdrop;
  /** Main fill, second fill, and the accent used for props and highlights. */
  colors: readonly [string, string, string];
  person?: Person;
  /** Which side the person stands on in a wide frame. */
  side?: 'left' | 'right';
  prop?: PropId;
  headline?: string;
  /** `stroke` is outlined text, `plate` sits on a solid block, `plain` is quiet text. */
  lettering?: 'stroke' | 'plate' | 'plain';
  ink?: string;
}

/** Fonts the painter needs. Load them before the first paint. */
export const HEADLINE_FONT = 'Anton';

function backdrop(ctx: Ctx, w: number, recipe: Recipe) {
  const [main, second, accent] = recipe.colors;
  const rng = seeded(main.length * 97 + parseInt(main.slice(1), 16));
  const cx = w * (recipe.side === 'left' ? 0.36 : 0.64);
  const fill = (style: string | CanvasGradient) => {
    ctx.fillStyle = style;
    ctx.fillRect(0, 0, w, 100);
  };
  const radial = (x: number, y: number, r: number, inner: string, outer: string) => {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    return g;
  };

  switch (recipe.backdrop) {
    case 'flat':
      fill(main);
      ctx.fillStyle = second;
      ctx.fillRect(0, 78, w, 22);
      break;
    case 'glow':
      fill(radial(cx, 45, w * 0.75, tint(main, 0.3), second));
      break;
    case 'burst':
      fill(main);
      ctx.fillStyle = second;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, 55);
        ctx.lineTo(cx + Math.cos(a) * 260, 55 + Math.sin(a) * 260);
        ctx.lineTo(cx + Math.cos(a + 0.22) * 260, 55 + Math.sin(a + 0.22) * 260);
        ctx.fill();
      }
      fill(radial(cx, 55, w * 0.55, fade(tint(main, 0.55), 0.75), fade(main, 0)));
      break;
    case 'split':
      fill(main);
      ctx.fillStyle = second;
      ctx.beginPath();
      ctx.moveTo(w * 0.56, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, 100);
      ctx.lineTo(w * 0.44, 100);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.56, -2);
      ctx.lineTo(w * 0.44, 102);
      ctx.stroke();
      break;
    case 'peaks': {
      const sky = ctx.createLinearGradient(0, 0, 0, 80);
      sky.addColorStop(0, main);
      sky.addColorStop(1, tint(second, 0.35));
      fill(sky);
      ctx.fillStyle = radial(w * 0.5, 52, 30, 'rgba(255,250,225,0.95)', 'rgba(255,250,225,0)');
      ctx.fillRect(0, 0, w, 100);
      for (const [base, height, color] of [
        [66, 38, tint(second, 0.05)],
        [80, 34, tint(second, -0.35)],
        [96, 26, tint(second, -0.62)],
      ] as const) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-5, 101);
        for (let x = -5; x <= w + 14; x += 14) ctx.lineTo(x + rng() * 8, base - rng() * height);
        ctx.lineTo(w + 20, 101);
        ctx.fill();
      }
      break;
    }
    case 'room':
      fill(radial(w * 0.5, 30, w * 0.8, tint(main, 0.18), tint(second, -0.2)));
      for (let i = 0; i < 22; i++) {
        const r = 3 + rng() * 8;
        ctx.fillStyle = fade(i % 3 ? accent : '#ffffff', 0.1 + rng() * 0.22);
        ctx.beginPath();
        ctx.arc(rng() * w, rng() * 70, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = fade('#000000', 0.35);
      ctx.fillRect(0, 84, w, 16);
      break;
    case 'grid':
      fill(radial(cx, 40, w * 0.8, main, second));
      ctx.strokeStyle = fade(accent, 0.4);
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      for (let i = -14; i <= 14; i++) {
        ctx.moveTo(w / 2 + i * 6, 60);
        ctx.lineTo(w / 2 + i * 34, 100);
      }
      for (let i = 0; i < 7; i++) {
        const y = 60 + 40 * (i / 6) ** 2;
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
      break;
  }
}

/** Give a drawing the thick white cut-out outline that creators put around subjects. */
function sticker(ctx: Ctx, w: number, outline: number, draw: (c: Ctx) => void) {
  const { a: scale } = ctx.getTransform();
  const layer = document.createElement('canvas');
  layer.width = Math.ceil(w * scale);
  layer.height = Math.ceil(100 * scale);
  const c = layer.getContext('2d')!;
  c.scale(scale, scale);
  c.save();
  draw(c);
  c.restore();

  ctx.save();
  if (outline > 0) {
    const mask = document.createElement('canvas');
    mask.width = layer.width;
    mask.height = layer.height;
    const m = mask.getContext('2d')!;
    m.drawImage(layer, 0, 0);
    m.globalCompositeOperation = 'source-in';
    m.fillStyle = '#ffffff';
    m.fillRect(0, 0, mask.width, mask.height);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      ctx.drawImage(mask, Math.cos(a) * outline, Math.sin(a) * outline, w, 100);
    }
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 5 * scale;
    ctx.shadowOffsetY = 1.5 * scale;
  }
  ctx.drawImage(layer, 0, 0, w, 100);
  ctx.restore();
}

function wrap(words: string[], lines: number): string[] {
  if (lines === 1) return [words.join(' ')];
  // Try every break point and keep the split whose longest line is shortest.
  let best: string[] = [words.join(' ')];
  let bestLength = Infinity;
  for (let i = 1; i < words.length; i++) {
    const rest = wrap(words.slice(i), lines - 1);
    const candidate = [words.slice(0, i).join(' '), ...rest];
    const longest = Math.max(...candidate.map((l) => l.length));
    if (longest < bestLength) {
      best = candidate;
      bestLength = longest;
    }
  }
  return best;
}

export interface TextBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Largest setting of the text that fits the box, over one to three lines. */
export function fitText(ctx: Ctx, text: string, box: TextBox, font = HEADLINE_FONT): { size: number; lines: string[] } {
  const words = text.toUpperCase().split(/\s+/).filter(Boolean);
  let best = { size: 0, lines: [''] };
  for (let count = 1; count <= Math.min(3, words.length); count++) {
    const lines = wrap(words, count);
    ctx.font = `100px ${font}`;
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width), 1);
    const size = Math.min((box.w / widest) * 100, box.h / (lines.length * 1.06));
    if (size > best.size) best = { size, lines };
  }
  return best;
}

function headline(ctx: Ctx, recipe: Recipe, box: TextBox) {
  if (!recipe.headline) return;
  const { size, lines } = fitText(ctx, recipe.headline, box);
  const [main, , accent] = recipe.colors;
  const ink = recipe.ink ?? '#ffffff';
  ctx.save();
  ctx.font = `${size}px ${HEADLINE_FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  lines.forEach((text, i) => {
    const y = box.y + size * (0.94 + i * 1.06);
    if (recipe.lettering === 'plate') {
      ctx.fillStyle = accent;
      ctx.fillRect(box.x - 2, y - size * 0.92, ctx.measureText(text).width + 4, size * 1.05);
      ctx.fillStyle = relativeLuminance(parseHex(accent)) > 0.3 ? '#111214' : '#ffffff';
    } else if (recipe.lettering === 'plain') {
      ctx.fillStyle = recipe.ink ?? tint(main, 0.55);
    } else {
      ctx.strokeStyle = '#0c0d10';
      ctx.lineWidth = size * 0.17;
      ctx.strokeText(text, box.x, y);
      ctx.fillStyle = i === lines.length - 1 && lines.length > 1 ? accent : ink;
    }
    ctx.fillText(text, box.x, y);
  });
  ctx.restore();
}

/** Paint a recipe into the whole canvas. Wide and portrait canvases get their own composition. */
export function paintThumbnail(ctx: Ctx, width: number, height: number, recipe: Recipe): void {
  ctx.save();
  ctx.scale(height / 100, height / 100);
  const w = (width / height) * 100;
  const wide = w > 100;
  const right = recipe.side !== 'left';
  backdrop(ctx, w, recipe);

  const outline = recipe.backdrop === 'burst' || recipe.backdrop === 'split' ? 1.5 : 0;
  const { prop, person } = recipe;
  if (prop) {
    const x = !person ? w * (wide ? 0.68 : 0.5) : wide ? w * (right ? 0.36 : 0.62) : w * 0.74;
    const y = wide ? (person ? 66 : 54) : person ? 45 : 60;
    const scale = person ? (wide ? 0.92 : 0.66) : wide ? 1.35 : 1.05;
    sticker(ctx, w, outline * 0.7, (c) => {
      c.translate(x, y);
      c.scale(scale, scale);
      PROPS[prop](c, recipe.colors[2]);
    });
  }
  if (person) {
    sticker(ctx, w, outline, (c) => {
      c.translate(wide ? w * (right ? 0.77 : 0.23) : w * (prop ? 0.4 : 0.5), 101);
      const scale = wide ? 0.97 : 0.74;
      c.scale(right ? scale : -scale, scale);
      drawPerson(c, person);
    });
  }

  const box: TextBox = wide
    ? person
      ? { x: right ? 6 : w * 0.44, y: 6, w: w * 0.5, h: prop ? 34 : 62 }
      : { x: 7, y: 16, w: w * 0.4, h: 66 }
    : { x: 5, y: 7, w: w - 10, h: 26 };
  headline(ctx, recipe, box);
  ctx.restore();
}

/** Head-and-shoulders channel picture. */
export function paintAvatar(ctx: Ctx, size: number, person: Person, background: string): void {
  ctx.save();
  ctx.scale(size / 100, size / 100);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 100, 100);
  ctx.translate(50, 122);
  ctx.scale(1.18, 1.18);
  drawPerson(ctx, person);
  ctx.restore();
}
