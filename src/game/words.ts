import type { TugChallengeDifficulty, TugChallengeType, WordPrompt } from './types';

export const TYPING_POOLS: Record<TugChallengeDifficulty, readonly string[]> = {
  easy: [
    'tug', 'rope', 'pull', 'grip', 'mud', 'dust', 'fast', 'win', 'rush', 'jump',
    'bold', 'kick', 'dash', 'fire', 'hero', 'peak', 'glow', 'snap', 'lift', 'team',
    'heave', 'clash', 'spark', 'boots', 'surge', 'chalk', 'arena', 'focus', 'rapid',
  ],
  medium: [
    'sprint', 'anchor', 'muscle', 'steady', 'charge', 'mighty', 'strain', 'victor',
    'rhythm', 'strike', 'hammer', 'rocket', 'thunder', 'gravity', 'reflex', 'kinetic',
    'balance', 'tackle', 'vortex', 'ignite', 'grapple', 'trench', 'impact', 'brawler',
    'cobalt', 'crimson', 'whistle', 'stadium', 'clutch', 'comeback', 'frenzy', 'bracing',
  ],
  hard: [
    'momentum', 'velocity', 'champion', 'bulldoze', 'leverage', 'fortress', 'stampede',
    'catapult', 'overload', 'colossus', 'dynamite', 'overdrive', 'keystroke', 'hyperdrive',
    'shockwave', 'earthquake', 'avalanche', 'juggernaut', 'unstoppable', 'acceleration',
    'adrenaline', 'equilibrium', 'thunderstorm', 'battleground', 'counterforce', 'powerhouse',
  ],
};

export const POWER_WORDS_BY_DIFFICULTY: Record<TugChallengeDifficulty, readonly string[]> = {
  easy: ['megapull', 'superwin', 'turbojet', 'bigforce', 'goldrope', 'hyperhit'],
  medium: ['thunderbolt', 'earthquake', 'supernova', 'avalanche', 'shockwave', 'titanforce'],
  hard: ['unstoppable', 'juggernaut', 'hypervelocity', 'electromagnetic', 'catastrophic', 'overclocked'],
};

function randInt(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function generateMathPrompt(
  difficulty: TugChallengeDifficulty,
  isPower: boolean,
  rng: () => number = Math.random
): WordPrompt {
  if (difficulty === 'easy') {
    const opRoll = rng();
    if (isPower) {
      const a = randInt(12, 25, rng);
      const b = randInt(9, 19, rng);
      return {
        display: `${a} + ${b} =`,
        text: String(a + b),
        isPower: true,
      };
    }
    if (opRoll < 0.58) {
      const a = randInt(3, 15, rng);
      const b = randInt(2, 14, rng);
      return {
        display: `${a} + ${b} =`,
        text: String(a + b),
        isPower: false,
      };
    }
    const a = randInt(10, 24, rng);
    const b = randInt(2, a - 1, rng);
    return {
      display: `${a} − ${b} =`,
      text: String(a - b),
      isPower: false,
    };
  }

  if (difficulty === 'medium') {
    const opRoll = rng();
    if (isPower) {
      const a = randInt(11, 16, rng);
      const b = randInt(4, 9, rng);
      return {
        display: `${a} × ${b} =`,
        text: String(a * b),
        isPower: true,
      };
    }
    if (opRoll < 0.42) {
      const a = randInt(4, 12, rng);
      const b = randInt(3, 11, rng);
      return {
        display: `${a} × ${b} =`,
        text: String(a * b),
        isPower: false,
      };
    }
    if (opRoll < 0.72) {
      const divisor = randInt(3, 9, rng);
      const quotient = randInt(3, 12, rng);
      return {
        display: `${divisor * quotient} ÷ ${divisor} =`,
        text: String(quotient),
        isPower: false,
      };
    }
    const a = randInt(18, 48, rng);
    const b = randInt(12, 39, rng);
    return {
      display: `${a} + ${b} =`,
      text: String(a + b),
      isPower: false,
    };
  }

  // Hard difficulty: multi-step expressions, larger multiplication, division + add
  const opRoll = rng();
  if (isPower) {
    const a = randInt(6, 14, rng);
    const b = randInt(4, 11, rng);
    const c = randInt(4, 7, rng);
    return {
      display: `(${a} + ${b}) × ${c} =`,
      text: String((a + b) * c),
      isPower: true,
    };
  }
  if (opRoll < 0.4) {
    const a = randInt(11, 19, rng);
    const b = randInt(6, 14, rng);
    return {
      display: `${a} × ${b} =`,
      text: String(a * b),
      isPower: false,
    };
  }
  if (opRoll < 0.72) {
    const a = randInt(4, 11, rng);
    const b = randInt(4, 9, rng);
    const c = randInt(7, 24, rng);
    return {
      display: `${a} × ${b} + ${c} =`,
      text: String(a * b + c),
      isPower: false,
    };
  }
  const divisor = randInt(6, 12, rng);
  const quotient = randInt(6, 14, rng);
  const add = randInt(9, 25, rng);
  return {
    display: `${divisor * quotient} ÷ ${divisor} + ${add} =`,
    text: String(quotient + add),
    isPower: false,
  };
}

export function pickNextWord(
  wordsCompleted: number,
  rng: () => number = Math.random,
  challengeType: TugChallengeType = 'typing',
  difficulty: TugChallengeDifficulty = 'medium'
): WordPrompt {
  const isPower = (wordsCompleted + 1) % 5 === 0;
  if (challengeType === 'math') {
    return generateMathPrompt(difficulty, isPower, rng);
  }
  const pool = isPower ? POWER_WORDS_BY_DIFFICULTY[difficulty] : TYPING_POOLS[difficulty];
  const idx = Math.floor(rng() * pool.length) % pool.length;
  return { text: pool[idx], isPower };
}
