import type { Rect } from '../core/geometry';
import type { Niche } from '../data/rivals';
import type { Sample } from '../data/samples';
import { sampleArtwork, type Artwork } from '../lib/artwork';

/** The card under test. */
export interface TestCard {
  title: string;
  channel: string;
  avatar: string;
  niche: Niche;
  wide: Artwork;
  /** Headline position in the wide image, when the Remixer already knows it. */
  headline: Rect | null;
  /** Separate vertical cover. Without one, vertical surfaces crop the wide image. */
  tall: Artwork | null;
  /** Where vertical crops are centred, 0 (left) to 1 (right). */
  focus: number;
  /** Set while the images still come from a built-in sample. */
  sampleId: string | null;
}

export function cardFromSample(sample: Sample): TestCard {
  const { wide, tall, avatar } = sampleArtwork(sample);
  return {
    title: sample.title,
    channel: sample.channel,
    niche: sample.niche,
    avatar,
    wide,
    tall,
    headline: null,
    focus: 0.5,
    sampleId: sample.id,
  };
}

/** The image a surface actually shows for this card. */
export function sourceFor(card: TestCard, vertical: boolean): Artwork {
  return vertical && card.tall ? card.tall : card.wide;
}
