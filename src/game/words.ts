import type { WordPrompt } from './types';

export const STANDARD_WORDS: readonly string[] = [
  'tug', 'rope', 'pull', 'grip', 'heave', 'mud', 'dust', 'clash', 'spark', 'boots',
  'surge', 'sprint', 'turbo', 'anchor', 'muscle', 'steady', 'charge', 'mighty', 'crank',
  'strain', 'chalk', 'arena', 'victor', 'rhythm', 'strike', 'hammer', 'rocket', 'blaze',
  'thunder', 'gravity', 'reflex', 'momentum', 'kinetic', 'velocity', 'champion', 'balance',
  'bulldoze', 'leverage', 'tackle', 'fortress', 'vortex', 'ignite', 'stampede', 'catapult',
  'grapple', 'trench', 'impact', 'sprint', 'brawler', 'cobalt', 'crimson', 'whistle',
  'stadium', 'glory', 'focus', 'rapid', 'clutch', 'comeback', 'overload', 'frenzy',
  'typhoon', 'colossus', 'dynamite', 'overdrive', 'keystroke', 'hyper', 'knuckle', 'bracing',
];

export const POWER_WORDS: readonly string[] = [
  'thunderbolt',
  'megapull',
  'earthquake',
  'unstoppable',
  'supernova',
  'avalanche',
  'juggernaut',
  'hyperdrive',
  'shockwave',
  'powerhouse',
  'lightning',
  'titanforce',
];

export function generateWordQueue(count: number, seedOffset = 0): WordPrompt[] {
  const queue: WordPrompt[] = [];
  for (let i = 0; i < count; i++) {
    const isPower = (i + seedOffset + 1) % 5 === 0;
    const pool = isPower ? POWER_WORDS : STANDARD_WORDS;
    const idx = Math.floor(Math.random() * pool.length);
    queue.push({ text: pool[idx], isPower });
  }
  return queue;
}

export function pickNextWord(wordsCompleted: number, rng: () => number = Math.random): WordPrompt {
  const isPower = (wordsCompleted + 1) % 5 === 0;
  const pool = isPower ? POWER_WORDS : STANDARD_WORDS;
  const idx = Math.floor(rng() * pool.length) % pool.length;
  return { text: pool[idx], isPower };
}
