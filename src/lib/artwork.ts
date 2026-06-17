import { paintAvatar, paintThumbnail, HEADLINE_FONT, type Recipe } from '../art/thumbnail';
import type { Person } from '../art/person';
import { contrastHeatmap, luminanceHeatmap } from '../core/luminance';
import type { Pixels } from '../core/pixels';
import { RIVALS } from '../data/rivals';
import { SAMPLES, type Sample } from '../data/samples';
import { makeCanvas, readPixels, toCanvas, toUrl } from './canvas';

export interface Artwork {
  canvas: HTMLCanvasElement;
  url: string;
  aspect: number;
}

export function artwork(canvas: HTMLCanvasElement): Artwork {
  return { canvas, url: toUrl(canvas), aspect: canvas.width / canvas.height };
}

export function paintRecipe(recipe: Recipe, width: number, height: number): Artwork {
  const [canvas, ctx] = makeCanvas(width, height);
  paintThumbnail(ctx, width, height, recipe);
  return artwork(canvas);
}

export function avatarUrl(person: Person, background: string): string {
  const [canvas, ctx] = makeCanvas(96, 96);
  paintAvatar(ctx, 96, person, background);
  return toUrl(canvas);
}

/** The painter draws text straight away, so its font has to be ready first. */
export async function loadHeadlineFonts(): Promise<void> {
  await Promise.all([
    document.fonts.load(`100px ${HEADLINE_FONT}`),
    document.fonts.load('expanded 900 100px "Archivo Variable"'),
  ]);
}

function memo<K, V>(make: (key: K) => V): (key: K) => V {
  const cache = new Map<K, V>();
  return (key) => {
    let value = cache.get(key);
    if (value === undefined) {
      value = make(key);
      cache.set(key, value);
    }
    return value;
  };
}

const wideRival = memo((i: number) => paintRecipe(RIVALS[i].recipe, 640, 360));
const tallRival = memo((i: number) => paintRecipe(RIVALS[i].recipe, 360, 480));

export function rivalArtwork(index: number, vertical: boolean): Artwork {
  return vertical ? tallRival(index) : wideRival(index);
}

export const rivalAvatar = memo((i: number) => avatarUrl(RIVALS[i].host, RIVALS[i].recipe.colors[1]));

const wideRivalPixels = memo((i: number) => readPixels(wideRival(i).canvas, 160, 90));
const tallRivalPixels = memo((i: number) => readPixels(tallRival(i).canvas, 90, 120));

/** Small copy of a rival image for measuring. */
export function rivalPixels(index: number, vertical: boolean): Pixels {
  return vertical ? tallRivalPixels(index) : wideRivalPixels(index);
}

export const sampleArtwork = memo((sample: Sample) => ({
  wide: paintRecipe(sample.recipe, 1280, 720),
  tall: paintRecipe(sample.recipe, 900, 1200),
  avatar: avatarUrl(sample.host, sample.recipe.colors[1]),
}));

export const firstSample = SAMPLES[0];

export function heatUrl(px: Pixels, kind: 'luminance' | 'contrast'): string {
  return toUrl(toCanvas(kind === 'luminance' ? luminanceHeatmap(px) : contrastHeatmap(px)));
}

const heatCache = new Map<string, string>();

export function rivalHeatUrl(index: number, vertical: boolean, kind: 'luminance' | 'contrast'): string {
  const key = `${index}/${vertical}/${kind}`;
  let url = heatCache.get(key);
  if (!url) {
    url = heatUrl(rivalPixels(index, vertical), kind);
    heatCache.set(key, url);
  }
  return url;
}
