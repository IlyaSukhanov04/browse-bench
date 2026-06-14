import type { Person } from '../art/person';
import type { Recipe } from '../art/thumbnail';

export const NICHES = ['tech', 'gaming', 'food', 'fitness', 'money', 'travel'] as const;
export type Niche = (typeof NICHES)[number];

export const NICHE_LABEL: Record<Niche, string> = {
  tech: 'Tech',
  gaming: 'Gaming',
  food: 'Food',
  fitness: 'Fitness',
  money: 'Money',
  travel: 'Travel',
};

export interface Rival {
  niche: Niche;
  title: string;
  channel: string;
  views: string;
  age: string;
  duration: string;
  recipe: Recipe;
  /** Face for the channel picture when the thumbnail has none. */
  host: Person;
}

const FACES = {
  ana: { skin: '#e3ab86', hair: 'long', hairColor: '#4a2c1c', shirt: '#e8eaee', mood: 'grin' },
  ben: { skin: '#f0c4a0', hair: 'short', hairColor: '#7a4a26', shirt: '#2f3a4c', mood: 'shock' },
  chi: { skin: '#8a5636', hair: 'curly', hairColor: '#1d1512', shirt: '#f2b632', mood: 'grin' },
  dov: { skin: '#d9a47c', hair: 'cap', hairColor: '#c8342b', shirt: '#23262c', mood: 'shock', beard: true },
  eli: { skin: '#f3cfb0', hair: 'bald', hairColor: '#5a3c28', shirt: '#17181b', mood: 'focus', beard: true, glasses: true },
  fay: { skin: '#5f3a26', hair: 'bun', hairColor: '#15100e', shirt: '#d8447a', mood: 'grin' },
  gus: { skin: '#eab48e', hair: 'beanie', hairColor: '#2f6f62', shirt: '#b6492f', mood: 'focus' },
  hana: { skin: '#f2caa6', hair: 'bun', hairColor: '#1c1718', shirt: '#4f7fd0', mood: 'shock', glasses: true },
} satisfies Record<string, Person>;

const face = (id: keyof typeof FACES, overrides: Partial<Person> = {}): Person => ({ ...FACES[id], ...overrides });

function rival(
  niche: Niche,
  title: string,
  channel: string,
  [views, age, duration]: [string, string, string],
  host: Person,
  recipe: Recipe,
): Rival {
  return { niche, title, channel, views, age, duration, host, recipe };
}

export const RIVALS: readonly Rival[] = [
  rival('tech', 'I replaced my laptop with a phone for 30 days', 'Desk Setup Ana', ['1.2M', '3 days ago', '14:22'], face('ana'), {
    backdrop: 'glow', colors: ['#3a6fd8', '#0e1a3a', '#ffcf33'], person: face('ana', { mood: 'shock' }), prop: 'phone', headline: '30 days', lettering: 'stroke',
  }),
  rival('tech', 'This $90 mini PC should not be this good', 'Benchline', ['486K', '1 day ago', '11:08'], face('ben'), {
    backdrop: 'grid', colors: ['#23304a', '#0a0e18', '#38d6c4'], prop: 'chip', headline: 'How is this $90?', lettering: 'plate',
  }),
  rival('tech', 'Building a silent PC from scratch (full guide)', 'Quiet Builds', ['92K', '2 weeks ago', '38:51'], face('eli'), {
    backdrop: 'room', colors: ['#4a4f58', '#1c1e23', '#e07b39'], person: face('eli'), prop: 'chip', headline: 'Zero noise', lettering: 'plain',
  }),
  rival('tech', '7 laptop settings to change right now', 'Hana Explains', ['2.1M', '5 months ago', '8:47'], face('hana'), {
    backdrop: 'split', colors: ['#e8413a', '#1f8f5f', '#ffe04a'], person: face('hana'), prop: 'laptop', headline: 'Turn this off', lettering: 'stroke',
  }),
  rival('tech', 'My honest review after one year of daily use', 'Slow Tech', ['58K', '6 days ago', '19:30'], face('gus'), {
    backdrop: 'flat', colors: ['#d8d3c8', '#b5ab9a', '#5a6b7a'], prop: 'phone', headline: 'One year later', lettering: 'plain', ink: '#3b3a37',
  }),
  rival('tech', 'The camera nobody is talking about', 'Frame & Lens', ['310K', '4 days ago', '12:15'], face('chi'), {
    backdrop: 'glow', colors: ['#7a2e8c', '#1c0a28', '#ff8a3c'], person: face('chi'), side: 'left', prop: 'camera', headline: 'Better?', lettering: 'stroke',
  }),

  rival('gaming', 'I beat the hardest level with one hand', 'DovPlays', ['3.4M', '2 days ago', '21:04'], face('dov'), {
    backdrop: 'burst', colors: ['#f0342b', '#b3140f', '#ffe23d'], person: face('dov'), prop: 'controller', headline: 'One hand!', lettering: 'stroke',
  }),
  rival('gaming', 'Every secret ending explained in 12 minutes', 'Lore Desk', ['740K', '1 week ago', '12:00'], face('hana'), {
    backdrop: 'grid', colors: ['#3c1a6e', '#0d0620', '#ff4fd0'], prop: 'trophy', headline: 'Secret ending', lettering: 'stroke',
  }),
  rival('gaming', 'Speedrunning a game I have never played', 'Blind Runs', ['1.1M', '3 weeks ago', '27:40'], face('ben'), {
    backdrop: 'split', colors: ['#1450c8', '#e8a30c', '#ffffff'], person: face('ben'), side: 'left', prop: 'clock', headline: 'No practice', lettering: 'stroke',
  }),
  rival('gaming', 'Cozy farm tour, year 4 (no commentary)', 'Soft Pixels', ['64K', '8 days ago', '45:12'], face('fay'), {
    backdrop: 'peaks', colors: ['#7ec8e3', '#6aa84f', '#e9826a'], prop: 'tent', headline: 'Year 4', lettering: 'plain', ink: '#ffffff',
  }),
  rival('gaming', 'The worst rated controller on the internet', 'Pad Lab', ['905K', '5 days ago', '15:33'], face('gus'), {
    backdrop: 'glow', colors: ['#2b8a57', '#07261a', '#ff5a3c'], person: face('gus', { mood: 'shock' }), prop: 'controller', headline: '1 star', lettering: 'plate',
  }),
  rival('gaming', '100 players, one winner: community finals', 'Arena Weekly', ['212K', '11 hours ago', '58:19'], face('chi'), {
    backdrop: 'burst', colors: ['#5a2bd8', '#3b14a0', '#ffd21f'], person: face('chi', { mood: 'shock' }), side: 'left', prop: 'trophy', headline: 'Finals', lettering: 'plate',
  }),

  rival('food', 'The burger that took me 2 years to get right', 'Salt & Smoke', ['1.8M', '6 days ago', '16:45'], face('dov'), {
    backdrop: 'room', colors: ['#6b2f16', '#1f0d07', '#ffb03a'], prop: 'burger', headline: '2 years', lettering: 'stroke',
  }),
  rival('food', '15 minute noodles I make every single week', 'Hana Cooks', ['2.6M', '2 months ago', '6:18'], face('hana'), {
    backdrop: 'flat', colors: ['#f4c23c', '#e39b1d', '#c62f2a'], person: face('hana', { mood: 'grin' }), prop: 'noodles', headline: '15 min', lettering: 'plate',
  }),
  rival('food', 'Cooking eggs wrong in 10 different ways', 'Pan Theory', ['530K', '3 days ago', '13:27'], face('eli'), {
    backdrop: 'glow', colors: ['#c4cfd8', '#7c8c99', '#e0482f'], person: face('eli', { mood: 'shock' }), prop: 'skillet', headline: 'Stop!', lettering: 'stroke',
  }),
  rival('food', 'I ate only street food for a week', 'Chi Eats', ['4.2M', '1 year ago', '24:09'], face('chi'), {
    backdrop: 'split', colors: ['#e2543c', '#24786e', '#ffd94a'], person: face('chi'), side: 'left', prop: 'noodles', headline: '7 days', lettering: 'stroke',
  }),
  rival('food', 'Sunday prep: five lunches, one pan', 'Weeknight', ['147K', '9 days ago', '10:52'], face('ana'), {
    backdrop: 'flat', colors: ['#dfe5d6', '#b9c5a6', '#5b7a3c'], prop: 'skillet', headline: 'Five lunches', lettering: 'plain', ink: '#3f5230',
  }),
  rival('food', 'Fast food vs homemade: blind taste test', 'Taste Bracket', ['980K', '4 days ago', '18:36'], face('fay'), {
    backdrop: 'burst', colors: ['#ff8a1f', '#e2640a', '#ffffff'], person: face('fay', { mood: 'shock' }), prop: 'burger', headline: 'Fooled', lettering: 'stroke',
  }),

  rival('fitness', 'I trained 10 minutes a day for 100 days', 'Tiny Habits Gym', ['5.1M', '7 months ago', '12:40'], face('gus'), {
    backdrop: 'split', colors: ['#5d6672', '#e6b012', '#ff4f2e'], person: face('gus'), prop: 'dumbbell', headline: '100 days', lettering: 'stroke',
  }),
  rival('fitness', 'Fix your squat in 5 minutes', 'Form Check', ['820K', '2 weeks ago', '5:26'], face('chi'), {
    backdrop: 'glow', colors: ['#24a0c8', '#08303f', '#ffe23d'], person: face('chi', { mood: 'focus' }), side: 'left', prop: 'clock', headline: '5 min fix', lettering: 'plate',
  }),
  rival('fitness', 'What I eat in a day while training for a marathon', 'Long Run Ana', ['276K', '5 days ago', '17:03'], face('ana'), {
    backdrop: 'peaks', colors: ['#f2a65a', '#b0503f', '#ffffff'], person: face('ana'), prop: 'noodles', headline: 'Full day', lettering: 'stroke',
  }),
  rival('fitness', 'Home gym under $200, everything I bought', 'Garage Reps', ['1.4M', '1 month ago', '14:58'], face('dov'), {
    backdrop: 'room', colors: ['#3a3d44', '#101114', '#e23a2e'], prop: 'dumbbell', headline: 'Under $200', lettering: 'plate',
  }),
  rival('fitness', 'Gentle stretching for stiff mornings', 'Move Softly', ['390K', '3 months ago', '20:00'], face('fay'), {
    backdrop: 'flat', colors: ['#e9d5dc', '#cda8b6', '#7a4560'], person: face('fay'), headline: 'Morning stretch', lettering: 'plain', ink: '#6a3a52',
  }),
  rival('fitness', 'The science of getting stronger after 40', 'Evidence Reps', ['618K', '6 days ago', '22:11'], face('eli'), {
    backdrop: 'grid', colors: ['#1d4460', '#071521', '#6fe08c'], person: face('eli'), prop: 'chart', headline: 'After 40', lettering: 'stroke',
  }),

  rival('money', 'How I saved my first $10,000', 'Plain Budget', ['1.6M', '4 months ago', '13:14'], face('fay'), {
    backdrop: 'glow', colors: ['#1f9c5a', '#063220', '#ffd21f'], person: face('fay'), prop: 'coins', headline: '$10,000', lettering: 'stroke',
  }),
  rival('money', '5 money mistakes everyone makes at 25', 'Ben on Money', ['2.9M', '8 months ago', '10:39'], face('ben'), {
    backdrop: 'burst', colors: ['#e2352c', '#a3150f', '#ffffff'], person: face('ben'), prop: 'crash', headline: 'Broke at 25', lettering: 'stroke',
  }),
  rival('money', 'Index funds explained like you are twelve', 'Slow Money', ['710K', '3 weeks ago', '9:55'], face('hana'), {
    backdrop: 'flat', colors: ['#f3f1ea', '#d9d4c5', '#2f6fd6'], prop: 'chart', headline: 'Index funds', lettering: 'plain', ink: '#26303c',
  }),
  rival('money', 'Is renting actually cheaper? I did the math', 'Numbers Desk', ['455K', '2 days ago', '15:48'], face('eli'), {
    backdrop: 'split', colors: ['#24406e', '#c9552e', '#ffe04a'], person: face('eli', { mood: 'shock' }), prop: 'coins', headline: 'Do the math', lettering: 'plate',
  }),
  rival('money', 'My side project made $412 this month', 'Small Launches', ['83K', '16 hours ago', '11:21'], face('gus'), {
    backdrop: 'room', colors: ['#2f4f6e', '#0f1b29', '#7fd8ff'], person: face('gus', { mood: 'grin' }), side: 'left', prop: 'laptop', headline: '$412', lettering: 'stroke',
  }),
  rival('money', 'The market dropped. Here is what I did.', 'Calm Investor', ['1.0M', '1 day ago', '8:02'], face('ana'), {
    backdrop: 'grid', colors: ['#4a0f16', '#120305', '#ff4a42'], prop: 'crash', headline: 'Don’t panic', lettering: 'stroke',
  }),

  rival('travel', '48 hours in the mountains with no plan', 'Loose Itinerary', ['670K', '5 days ago', '19:17'], face('gus'), {
    backdrop: 'peaks', colors: ['#3d7fc4', '#3a5a7c', '#ff8a2a'], person: face('gus', { mood: 'grin' }), prop: 'tent', headline: 'No plan', lettering: 'stroke',
  }),
  rival('travel', 'The cheapest flight trick that still works', 'Seat 34B', ['3.7M', '2 months ago', '7:44'], face('ben'), {
    backdrop: 'glow', colors: ['#38b6f0', '#0a4a86', '#ff4438'], person: face('ben'), prop: 'plane', headline: '$19 flight', lettering: 'plate',
  }),
  rival('travel', 'Living in a van for a winter: what it cost', 'Heater On', ['1.3M', '3 weeks ago', '23:36'], face('dov'), {
    backdrop: 'peaks', colors: ['#a9bfd4', '#7488a0', '#e8482e'], prop: 'tent', headline: 'Real cost', lettering: 'plate',
  }),
  rival('travel', 'I packed one bag for 6 months', 'Carry-On Chi', ['889K', '1 month ago', '12:29'], face('chi'), {
    backdrop: 'burst', colors: ['#12a594', '#0a7568', '#ffe04a'], person: face('chi', { mood: 'shock' }), prop: 'camera', headline: 'One bag', lettering: 'stroke',
  }),
  rival('travel', 'Quiet towns worth the detour', 'Side Roads', ['41K', '12 days ago', '16:20'], face('ana'), {
    backdrop: 'peaks', colors: ['#f0c9a0', '#8a7a9c', '#b5483a'], prop: 'pin', headline: 'Side roads', lettering: 'plain', ink: '#4a3a52',
  }),
  rival('travel', 'Do not visit before watching this', 'Local Guide Hana', ['2.2M', '9 months ago', '14:06'], face('hana'), {
    backdrop: 'split', colors: ['#d8342b', '#2f2f3a', '#ffd21f'], person: face('hana'), prop: 'pin', headline: 'Don’t go', lettering: 'stroke',
  }),
];
