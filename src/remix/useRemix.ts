import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { RGB } from '../core/color';
import type { Rect } from '../core/geometry';
import { colorStats, harmonize } from '../core/grade';
import { detectKeyColor, featherEdge, isScreen, removeBackground, trimTransparent } from '../core/keying';
import { asLight, extractPalette, paletteContrast, paletteRoles, type PaletteRoles, type Swatch } from '../core/palette';
import { composeRemix, paintBackdrop } from '../core/remix';
import { coverCrop, RATIO } from '../core/safeZones';
import { measureTextContrast, type TextContrast } from '../core/textContrast';
import { readPixels, toCanvas } from '../lib/canvas';
import { drawHeadline } from './headline';
import type { RemixState } from './state';

export interface Rendered {
  canvas: HTMLCanvasElement;
  /** Where the headline is, 0..1 of the frame. */
  headline: Rect | null;
}

export interface Remix {
  palette: Swatch[];
  roles: PaletteRoles;
  /** Strongest contrast between the reference's main colours. */
  referenceContrast: number;
  /** Colour being keyed out. Null when the subject is already transparent. */
  keyColor: RGB | null;
  headlineContrast: TextContrast | null;
  frame: HTMLCanvasElement | null;
  render: (width: number) => Rendered;
}

const PREVIEW_WIDTH = 640;
const FULL_WIDTH = 1280;
const SUBJECT_SIDE = 1280;

export function useRemix(state: RemixState): Remix {
  // Sliders stay responsive because the pixel work follows a deferred copy of the settings.
  const { reference, subject, backdropPhoto, settings } = useDeferredValue(state);

  const analysis = useMemo(() => {
    const px = readPixels(reference.art.canvas, 320, 320 / reference.art.aspect);
    const palette = extractPalette(px);
    return {
      palette,
      roles: paletteRoles(palette),
      referenceContrast: paletteContrast(palette),
      stats: colorStats(px),
    };
  }, [reference.art]);
  const { palette, roles, stats, referenceContrast } = analysis;

  const raw = useMemo(() => {
    const { width, height } = subject.art.canvas;
    const scale = Math.min(1, SUBJECT_SIDE / Math.max(width, height));
    return readPixels(subject.art.canvas, width * scale, height * scale);
  }, [subject.art]);
  const detected = useMemo(() => detectKeyColor(raw), [raw]);

  const { cutout, keyColor: pickedKey, tolerance, softness, feather, despill } = settings;
  const keyColor = pickedKey ?? detected?.color ?? null;
  const cut = useMemo(() => {
    if (cutout === 'off' || !keyColor) return trimTransparent(raw);
    const reach = cutout === 'auto' ? (isScreen(keyColor) ? 'everywhere' : 'connected') : cutout;
    const keyed = removeBackground(raw, { key: keyColor, tolerance, softness, reach, despill });
    return trimTransparent(featherEdge(keyed, (feather * raw.height) / 720));
  }, [raw, cutout, keyColor, tolerance, softness, feather, despill]);

  const graded = useMemo(() => harmonize(cut, stats, settings.harmonize), [cut, stats, settings.harmonize]);

  const compose = useCallback(
    (width: number) => {
      const height = Math.round((width * 9) / 16);
      const backdrop =
        settings.backdrop === 'photo'
          ? backdropPhoto
            ? readPixels(backdropPhoto.canvas, width, height, coverCrop(backdropPhoto.aspect, RATIO.wide))
            : paintBackdrop('fade', roles, width, height)
          : paintBackdrop(settings.backdrop, roles, width, height);
      const headline = drawHeadline(settings.headline, roles, settings.backdrop, width, height);
      const pixels = composeRemix({
        backdrop,
        subject: graded,
        placement: settings.placement,
        shadow: { opacity: settings.shadow, blur: 26, dx: 14, dy: 10 },
        rim: { color: settings.rimColor ?? asLight(roles.accent), strength: settings.rim, size: 16 },
        text: headline?.pixels ?? null,
        textBehind: settings.headline.behind,
        sharpness: settings.sharpness,
      });
      return { pixels, bounds: headline?.bounds ?? null };
    },
    [settings, backdropPhoto, roles, graded],
  );

  const [output, setOutput] = useState<Pick<Remix, 'frame' | 'headlineContrast'>>({
    frame: null,
    headlineContrast: null,
  });
  useEffect(() => {
    // A quick half-size pass first, then the real thing once the controls have settled.
    const draft = compose(PREVIEW_WIDTH);
    setOutput({
      frame: toCanvas(draft.pixels),
      headlineContrast: draft.bounds && measureTextContrast(draft.pixels, draft.bounds),
    });
    const timer = setTimeout(() => {
      const frame = toCanvas(compose(FULL_WIDTH).pixels);
      setOutput((o) => ({ ...o, frame }));
    }, 220);
    return () => clearTimeout(timer);
  }, [compose]);

  const render = useCallback(
    (width: number) => {
      const { pixels, bounds } = compose(width);
      return { canvas: toCanvas(pixels), headline: bounds };
    },
    [compose],
  );

  return { palette, roles, referenceContrast, keyColor, render, ...output };
}
