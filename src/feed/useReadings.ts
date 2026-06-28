import { useMemo } from 'react';
import { signatureOf, standOut, type StandOut } from '../core/attention';
import { squintSurvival } from '../core/blur';
import { project, type Rect } from '../core/geometry';
import { neighbourSlots, type FeedLayout, type FeedSequence } from '../core/layout';
import { luminanceStats } from '../core/luminance';
import type { Pixels } from '../core/pixels';
import { coverCrop, hiddenShare, RATIO, zonesFor, type OverlayId } from '../core/safeZones';
import { findTextRegion, measureTextContrast, type TextContrast } from '../core/textContrast';
import { rivalPixels } from '../lib/artwork';
import { readPixels } from '../lib/canvas';
import { sourceFor, type TestCard } from './card';
import { OVERLAY_IDS } from './lenses';

export interface Readings {
  /** Part of the source image the surface shows. */
  visible: Rect;
  frame: Pixels;
  standOut: StandOut;
  /** Headline position in the source image. Null when none was found. */
  text: Rect | null;
  /** Null when there is no headline, or the surface crops it away entirely. */
  textContrast: TextContrast | null;
  squint: number;
  range: number;
  /** Share of the headline each kind of placement hides. Null without a headline. */
  hidden: Record<OverlayId, number> | null;
}

interface Input {
  card: TestCard;
  vertical: boolean;
  layout: FeedLayout;
  sequence: FeedSequence;
  slot: number;
  /** Headline box drawn by hand, which wins over the detected one. */
  manualText: Rect | null;
  squintPx: number;
}

/** Blur used for the squint reading while the squint lens is off. */
const DEFAULT_SQUINT = 4;

export function useReadings({ card, vertical, layout, sequence, slot, manualText, squintPx }: Input): Readings {
  const source = sourceFor(card, vertical);

  const detected = useMemo(() => {
    const w = source.aspect >= 1 ? 320 : 240;
    return findTextRegion(readPixels(source.canvas, w, w / source.aspect));
  }, [source]);

  const { visible, frame, signature, range } = useMemo(() => {
    const crop = coverCrop(source.aspect, vertical ? RATIO.cover : RATIO.wide, card.focus);
    const px = vertical ? readPixels(source.canvas, 240, 320, crop) : readPixels(source.canvas, 320, 180, crop);
    return { visible: crop, frame: px, signature: signatureOf(px), range: luminanceStats(px).range };
  }, [source, vertical, card.focus]);

  const score = useMemo(() => {
    const around = neighbourSlots(layout, slot)
      .map((s) => sequence[s])
      .filter((r) => typeof r === 'number')
      .map((r) => signatureOf(rivalPixels(r, vertical)));
    return standOut(signature, around);
  }, [layout, sequence, slot, vertical, signature]);

  const known = source === card.wide ? card.headline : null;
  const text = manualText ?? known ?? detected;
  const textContrast = useMemo(() => {
    const shown = text && project(text, visible);
    return shown ? measureTextContrast(frame, shown) : null;
  }, [text, visible, frame]);

  const cardWidth = layout.boxes[slot]?.w ?? 320;
  const squint = useMemo(
    () => squintSurvival(frame, ((squintPx || DEFAULT_SQUINT) * frame.width) / cardWidth),
    [frame, squintPx, cardWidth],
  );

  const hidden = useMemo(() => {
    if (!text) return null;
    const share = (id: OverlayId) => hiddenShare(text, zonesFor(id, source.aspect, card.focus));
    return Object.fromEntries(OVERLAY_IDS.map((id) => [id, share(id)])) as Record<OverlayId, number>;
  }, [text, source, card.focus]);

  return { visible, frame, standOut: score, text, textContrast, squint, range, hidden };
}
