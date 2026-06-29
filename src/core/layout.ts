import { clamp } from './pixels';
import { pick, seeded } from './random';

export type Surface = 'home' | 'vertical' | 'row';
export type Device = 'desktop' | 'mobile';

export interface CardBox {
  slot: number;
  x: number;
  y: number;
  w: number;
  /** Full card height, including the title block. */
  h: number;
  /** Height of the image alone. */
  imageH: number;
}

export interface FeedLayout {
  /** Direction the feed scrolls in. */
  axis: 'x' | 'y';
  columns: number;
  boxes: CardBox[];
  width: number;
  height: number;
}

interface GridSpec {
  columns: number;
  gapX: number;
  gapY: number;
  padX: number;
  padY: number;
  aspect: number;
  metaH: number;
}

function gridSpec(surface: Exclude<Surface, 'row'>, device: Device, width: number): GridSpec {
  if (surface === 'home') {
    return device === 'mobile'
      ? { columns: 1, gapX: 0, gapY: 14, padX: 0, padY: 0, aspect: 16 / 9, metaH: 78 }
      : {
          columns: clamp(Math.floor((width - 32) / 240), 2, 5),
          gapX: 16,
          gapY: 28,
          padX: 20,
          padY: 20,
          aspect: 16 / 9,
          metaH: 96,
        };
  }
  return device === 'mobile'
    ? { columns: 3, gapX: 2, gapY: 2, padX: 0, padY: 0, aspect: 3 / 4, metaH: 0 }
    : {
        columns: clamp(Math.floor((width - 32) / 190), 3, 7),
        gapX: 6,
        gapY: 6,
        padX: 20,
        padY: 20,
        aspect: 3 / 4,
        metaH: 0,
      };
}

export const SHELVES = 3;
export const SHELF_TITLE_H = 40;

/** Position every card of a feed. The width is the scroll viewport's inner width in CSS pixels. */
export function layoutFeed(surface: Surface, device: Device, width: number, count: number): FeedLayout {
  if (surface === 'row') {
    const w = device === 'mobile' ? 168 : 256;
    const gap = device === 'mobile' ? 8 : 12;
    const pad = device === 'mobile' ? 12 : 20;
    const imageH = Math.round((w * 9) / 16);
    const h = imageH + 64;
    const perShelf = Math.ceil(count / SHELVES);
    const boxes = Array.from({ length: count }, (_, slot) => ({
      slot,
      x: pad + (slot % perShelf) * (w + gap),
      y: pad + SHELF_TITLE_H + Math.floor(slot / perShelf) * (h + SHELF_TITLE_H + gap),
      w,
      h,
      imageH,
    }));
    return {
      axis: 'x',
      columns: perShelf,
      boxes,
      width: pad * 2 + perShelf * w + (perShelf - 1) * gap,
      height: pad * 2 + SHELVES * (h + SHELF_TITLE_H) + (SHELVES - 1) * gap,
    };
  }

  const g = gridSpec(surface, device, width);
  const w = (width - g.padX * 2 - g.gapX * (g.columns - 1)) / g.columns;
  const imageH = w / g.aspect;
  const h = imageH + g.metaH;
  const boxes = Array.from({ length: count }, (_, slot) => ({
    slot,
    x: g.padX + (slot % g.columns) * (w + g.gapX),
    y: g.padY + Math.floor(slot / g.columns) * (h + g.gapY),
    w,
    h,
    imageH,
  }));
  const rows = Math.ceil(count / g.columns);
  return { axis: 'y', columns: g.columns, boxes, width, height: g.padY * 2 + rows * h + (rows - 1) * g.gapY };
}

/** `null` marks the tested card. Numbers index into the rival pool. */
export type FeedSequence = ReadonlyArray<number | null>;

export interface SequenceOptions {
  count: number;
  /** Rival indexes from the chosen niche. */
  niche: readonly number[];
  /** Everything else a real home feed mixes in. */
  others: readonly number[];
  targetSlot: number;
  seed: number;
  /** Share of cards from the chosen niche. */
  nicheShare?: number;
}

/** Fill a feed with rivals around the tested card without repeating a rival nearby. */
export function buildSequence(options: SequenceOptions): FeedSequence {
  const { count, niche, others, targetSlot, seed, nicheShare = 0.6 } = options;
  const rng = seeded(seed);
  const recent: number[] = [];
  const memory = Math.min(8, Math.max(0, niche.length + others.length - 2));
  return Array.from({ length: count }, (_, slot) => {
    if (slot === targetSlot) return null;
    const fresh = (pool: readonly number[]) => pool.filter((r) => !recent.includes(r));
    const nicheLeft = fresh(niche);
    const othersLeft = fresh(others);
    const useNiche = nicheLeft.length > 0 && (othersLeft.length === 0 || rng() < nicheShare);
    const pool = useNiche ? nicheLeft : othersLeft.length > 0 ? othersLeft : niche;
    const rival = pick(pool, rng);
    recent.push(rival);
    if (recent.length > memory) recent.shift();
    return rival;
  });
}

/** A slot far enough in that the scroll is up to speed, and never at the very end. */
export function randomTargetSlot(count: number, seed: number): number {
  return Math.floor(count * (0.4 + seeded(seed ^ 0x5bd1e995)() * 0.35));
}

/** Same idea for shelves: partway along one of the first `shelves`, so pass only those in view. */
export function randomShelfSlot(perShelf: number, seed: number, shelves = SHELVES): number {
  const rng = seeded(seed ^ 0x2545f491);
  return Math.floor(rng() * clamp(shelves, 1, SHELVES)) * perShelf + Math.floor(perShelf * (0.4 + rng() * 0.35));
}

/** Slots of the cards touching this one, for comparing it to what sits around it. */
export function neighbourSlots(layout: FeedLayout, slot: number): number[] {
  const me = layout.boxes[slot];
  if (!me) return [];
  const reachX = me.w * 0.5;
  const reachY = me.h * 0.5;
  return layout.boxes
    .filter(
      (b) =>
        b.slot !== slot &&
        b.x < me.x + me.w + reachX &&
        b.x + b.w > me.x - reachX &&
        b.y < me.y + me.h + reachY &&
        b.y + b.h > me.y - reachY,
    )
    .map((b) => b.slot);
}
