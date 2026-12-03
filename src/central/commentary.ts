export type CommentaryEventType =
  | 'match_start'
  | 'word_streak'
  | 'power_word'
  | 'math_power'
  | 'typo_stumble'
  | 'math_wrong'
  | 'lead_flip'
  | 'danger_zone'
  | 'spectator_join'
  | 'spectator_cheer'
  | 'victory'
  | 'bike_start'
  | 'bike_hijack'
  | 'bike_ko'
  | 'bike_crash'
  | 'bike_nitro'
  | 'bike_victory';

export interface CommentaryLine {
  id: string;
  event: CommentaryEventType;
  speaker: string;
  text: string;
  timestamp: number;
  team?: 'red' | 'blue';
}

const ANNOUNCERS = ['MC Keycap', 'Coach RopeBurn', 'Referee CapsLock', 'DJ Asphalt'] as const;

const TEMPLATES: Record<CommentaryEventType, readonly string[]> = {
  match_start: [
    'Fingers on home row! Somebody is taking a mud bath in the next 45 seconds.',
    'The rope is chalked, the keyboards are terrified. Let the Keystroke Clash begin!',
    'Ref blew the whistle! Tip: mashing random keys does NOT count as strategy.',
  ],
  word_streak: [
    '{player} is on a {streak}-combo heater! That keyboard is filing a formal complaint!',
    'Look at {player} go — {streak} straight hits without blinking. Pure caffeine energy!',
    '{player} just hit a {streak}x streak! The rope is practically smoking on {team} side!',
  ],
  power_word: [
    'BOOM! {player} detonated a GOLDEN POWER WORD! The whole stadium felt that yank!',
    '{player} crushed the Power Word and pulled half the colosseum with them!',
    'DOUBLE FORCE! {player} just turned a single word into a forklift for {team}!',
  ],
  math_power: [
    'GENIUS PULL! {player} cracked a GOLDEN EQUATION! Calculators everywhere just retired!',
    'BIG BRAIN HEAVE! {player} solved the Power Equation and dragged {team} forward!',
  ],
  typo_stumble: [
    'WHOA! {player} tripped over the spacebar and nearly ate dirt!',
    '{player} invented a brand new spelling of English. The rope was NOT impressed.',
    'Slip alert! {player} hit the wrong key and donated free mud inches!',
  ],
  math_wrong: [
    'OOPS! {player} tried to rewrite basic arithmetic and slid right into the dirt!',
    '{player} forgot to carry the one! That math slip cost {team} precious inches!',
  ],
  lead_flip: [
    'PLOT TWIST! {team} just stole the momentum right out of mid-air!',
    'Momentum flipped! {team} woke up and chose maximum velocity!',
    'Hold your popcorn, folks — {team} just yanked the ribbon back across center!',
  ],
  danger_zone: [
    'DANGER ZONE! One more big pull and {losingTeam} is going swimming in mud!',
    'Boots are sliding! {losingTeam} is hanging onto the pit edge by a fingernail!',
    'Mud-pit alert! Someone tell {losingTeam} to focus like their Wi-Fi is about to drop!',
  ],
  spectator_join: [
    '{player} pulled up a folding chair in the spectator stands! Welcome to the chaos!',
    'The crowd grows! {player} is watching live with zero stress and 100% judgment.',
  ],
  spectator_cheer: [
    'Crowd roar from {player}: "{cheer}" — the arena definitely felt that!',
    '{player} in the stands yells "{cheer}"! Peak armchair coaching right there.',
  ],
  victory: [
    'SPLASH! {team} wins the Tug of War! Somebody hand the losers a towel!',
    'GAME OVER! {team} dragged the rope straight to glory! MVP goes to {player}!',
    'IT IS ALL OVER! {team} takes the crown while {losingTeam} inspects the mud quality up close!',
  ],
  bike_start: [
    'Engines screaming across Canyon Route 66! Keep your fists up and eye the faster bikes!',
    'Green flag! Remember: if you cannot outrun their superbike, just HIJACK it!',
  ],
  bike_hijack: [
    'JACKED!! {player} leaped mid-air at 160 mph and stole {cheer} right off the asphalt!',
    'HIGHWAY ROBBERY! {player} booted the rival off and claimed {cheer} without even slowing down!',
  ],
  bike_ko: [
    'WHACK! {player} sent a rival tumbling into the canyon gravel with a brutal strike!',
    'LIGHTS OUT! {player} connected clean and cleared the passing lane!',
  ],
  bike_crash: [
    'CRUNCH! {player} kissed a canyon barricade — sparks flying everywhere!',
    'Ouch! {player} tested the bumper of highway traffic. Traffic won.',
  ],
  bike_nitro: [
    'AFTERBURNERS! {player} slammed the Nitro and turned the highway into a blur!',
  ],
  bike_victory: [
    'CHECKERED FLAG! {player} tore across the canyon finish line like an outlaw legend!',
    'CANYON KING! {player} wins Throttle Jack — nobody could keep their bike safe today!',
  ],
};

let commentSeq = 0;

export function createCommentaryLine(
  event: CommentaryEventType,
  params: {
    player?: string;
    team?: 'red' | 'blue';
    streak?: number;
    cheer?: string;
  } = {}
): CommentaryLine {
  const pool = TEMPLATES[event];
  const idx = (commentSeq + Math.floor(Math.random() * pool.length)) % pool.length;
  commentSeq += 1;

  const teamLabel = params.team === 'red' ? 'Crimson Titans' : params.team === 'blue' ? 'Cyan Striders' : 'the squad';
  const losingLabel = params.team === 'red' ? 'Cyan Striders' : 'Crimson Titans';

  const raw = pool[idx];
  const text = raw
    .replaceAll('{player}', params.player || 'A mystery typist')
    .replaceAll('{team}', teamLabel)
    .replaceAll('{losingTeam}', losingLabel)
    .replaceAll('{streak}', String(params.streak ?? 3))
    .replaceAll('{cheer}', params.cheer || 'PULL!');

  return {
    id: `c-${Date.now()}-${commentSeq}`,
    event,
    speaker: ANNOUNCERS[commentSeq % ANNOUNCERS.length],
    text,
    timestamp: Date.now(),
    team: params.team,
  };
}

export const SPECTATOR_CHEERS = [
  { id: 'pull', label: 'PULL HARDER!', short: 'PULL!' },
  { id: 'typo', label: 'NICE TYPO!', short: 'TYPO!' },
  { id: 'clutch', label: 'CLUTCH COMEBACK!', short: 'CLUTCH!' },
  { id: 'chaos', label: 'MUD BATH INCOMING!', short: 'MUD BATH!' },
] as const;

export const BUILDER_QUIPS = [
  'Hammering pixels into place... next game is cooking!',
  'Hard hats on! Our builder refuses to ship until it is ridiculously fun.',
  'Measuring twice, coding once. Tug of War is open while we weld the next arena!',
  'Caution: Wet paint and fresh physics engines inside this crate!',
] as const;
