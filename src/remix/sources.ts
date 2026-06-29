import { drawPerson, type Person } from '../art/person';
import { tint } from '../art/tint';
import { artwork, type Artwork } from '../lib/artwork';
import { makeCanvas } from '../lib/canvas';

interface SubjectSample {
  id: string;
  name: string;
  background: string;
  person: Person;
}

const SUBJECTS: readonly SubjectSample[] = [
  {
    id: 'green',
    name: 'Green screen',
    background: '#2fb457',
    person: { skin: '#eeb892', hair: 'long', hairColor: '#a8482a', shirt: '#2f5fd0', mood: 'shock' },
  },
  {
    id: 'white',
    name: 'White wall',
    background: '#eceae6',
    person: { skin: '#7d4c30', hair: 'curly', hairColor: '#1a1210', shirt: '#d8442f', mood: 'grin' },
  },
  {
    id: 'blue',
    name: 'Blue screen',
    background: '#2468d8',
    person: { skin: '#e0a67e', hair: 'short', hairColor: '#33221a', shirt: '#f0c230', mood: 'focus', beard: true, glasses: true },
  },
];

export interface NamedArt {
  id: string;
  name: string;
  art: Artwork;
}

let painted: NamedArt[] | null = null;

/** Raw "photos" on studio backdrops, with uneven lighting so the keyer has something to do. */
export function subjectSamples(): NamedArt[] {
  painted ??= SUBJECTS.map(({ id, name, background, person }) => {
    const [canvas, ctx] = makeCanvas(1280, 720);
    const light = ctx.createRadialGradient(400, 260, 80, 640, 360, 900);
    light.addColorStop(0, tint(background, 0.08));
    light.addColorStop(1, tint(background, -0.16));
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 1280, 720);
    // Off to one side, where the default remix puts them, so the divider lines both up.
    ctx.translate(384, 724);
    ctx.scale(6.6, 6.6);
    drawPerson(ctx, person);
    return { id, name, art: artwork(canvas) };
  });
  return painted;
}
