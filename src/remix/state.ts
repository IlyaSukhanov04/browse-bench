import type { Artwork } from '../lib/artwork';
import { sampleArtwork } from '../lib/artwork';
import { SAMPLES } from '../data/samples';
import type { RemixSettings } from './settings';
import { matchReference, START } from './settings';
import { subjectSamples, type NamedArt } from './sources';

export type SideId = 'photo' | 'reference' | 'remix' | 'a' | 'b';

export interface RemixState {
  reference: NamedArt;
  subject: NamedArt;
  /** The user's own backdrop picture. */
  backdropPhoto: Artwork | null;
  settings: RemixSettings;
  /** Finished remixes set aside to compare. */
  saved: { a: HTMLCanvasElement | null; b: HTMLCanvasElement | null };
  left: SideId;
  right: SideId;
}

export function referenceSamples(): NamedArt[] {
  return SAMPLES.map((s) => ({ id: s.id, name: s.name, art: sampleArtwork(s).wide }));
}

export function initialRemix(): RemixState {
  return {
    reference: referenceSamples()[0],
    subject: subjectSamples()[0],
    backdropPhoto: null,
    settings: matchReference(START),
    saved: { a: null, b: null },
    left: 'photo',
    right: 'remix',
  };
}
