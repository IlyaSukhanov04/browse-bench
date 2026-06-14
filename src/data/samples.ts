import type { Person } from '../art/person';
import type { Recipe } from '../art/thumbnail';
import type { Niche } from './rivals';

export interface Sample {
  id: string;
  name: string;
  /** What this sample is good for showing. */
  note: string;
  title: string;
  channel: string;
  niche: Niche;
  recipe: Recipe;
  host: Person;
}

const maker: Person = { skin: '#edb992', hair: 'short', hairColor: '#2b1a12', shirt: '#1f57d6', mood: 'shock' };
const baker: Person = { skin: '#7d4c30', hair: 'curly', hairColor: '#1a1210', shirt: '#ffffff', mood: 'grin' };
const hiker: Person = { skin: '#f0c8a6', hair: 'long', hairColor: '#b0522a', shirt: '#2f7a55', mood: 'grin' };
const coach: Person = { skin: '#cf9670', hair: 'bald', hairColor: '#2a1c14', shirt: '#c22d2d', mood: 'focus', beard: true };

export const SAMPLES: readonly Sample[] = [
  {
    id: 'bold',
    name: 'Bold cut-out',
    note: 'One face, one object, two words',
    title: 'I built a computer the size of a coin',
    channel: 'Tiny Machines',
    niche: 'tech',
    host: maker,
    recipe: { backdrop: 'burst', colors: ['#ffd21f', '#ffb300', '#ff3d2e'], person: maker, prop: 'chip', headline: 'So tiny', lettering: 'stroke' },
  },
  {
    id: 'warm',
    name: 'Warm close-up',
    note: 'Food fills the frame',
    title: 'The bakery trick for a perfect burger bun',
    channel: 'Crumb Lab',
    niche: 'food',
    host: baker,
    recipe: { backdrop: 'glow', colors: ['#d9481c', '#3a0d05', '#ffd34d'], person: baker, side: 'left', prop: 'burger', headline: 'One trick', lettering: 'stroke' },
  },
  {
    id: 'scenic',
    name: 'Quiet scenic',
    note: 'Pretty, but easy to scroll past',
    title: 'A slow weekend above the clouds',
    channel: 'North Ridge',
    niche: 'travel',
    host: hiker,
    recipe: { backdrop: 'peaks', colors: ['#b7cfe0', '#8fa9bd', '#7d97a8'], prop: 'tent', headline: 'A slow weekend', lettering: 'plain', ink: '#dfe9f0' },
  },
  {
    id: 'versus',
    name: 'Split versus',
    note: 'Two halves, one question',
    title: 'Cheap weights vs expensive weights: is there a difference?',
    channel: 'Strong Enough',
    niche: 'fitness',
    host: coach,
    recipe: { backdrop: 'split', colors: ['#171a20', '#2fd07c', '#ffffff'], person: coach, prop: 'dumbbell', headline: 'Worth it?', lettering: 'stroke' },
  },
];
