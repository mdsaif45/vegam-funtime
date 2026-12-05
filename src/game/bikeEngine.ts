export type BikeTierId =
  | 'royal-bullet'
  | 'baja-scrambler'
  | 'iron-chopper'
  | 'viper-gt'
  | 'apex-phantom';

export type BikeArchetype = 'brawler' | 'speedster' | 'blocker';
export type BikeDifficulty = 'easy' | 'medium' | 'hard';
export type BikeWeaponId = 'bat' | 'hockey' | 'gun' | 'grenade';
export type BikeRaceMode = 'race' | 'jack-it';

export type BikeMoveState =
  | 'cruising'
  | 'attackLeft'
  | 'attackRight'
  | 'shoot'
  | 'throwGrenade'
  | 'windup'
  | 'hijackLeap'
  | 'staggered'
  | 'wrecked'
  | 'nitro';

export interface WeaponSpec {
  id: BikeWeaponId;
  name: string;
  damage: number;
  rangeMeters: number;
  lateralReach: number;
  knockback: number;
  cooldownSec: number;
  isRanged: boolean;
}

export const WEAPON_SPECS: Record<BikeWeaponId, WeaponSpec> = {
  bat: {
    id: 'bat',
    name: 'Baseball Bat',
    damage: 34,
    rangeMeters: 16,
    lateralReach: 0.48,
    knockback: 1.4,
    cooldownSec: 0.3,
    isRanged: false,
  },
  hockey: {
    id: 'hockey',
    name: 'Hockey Stick',
    damage: 30,
    rangeMeters: 20,
    lateralReach: 0.66,
    knockback: 1.95,
    cooldownSec: 0.34,
    isRanged: false,
  },
  gun: {
    id: 'gun',
    name: 'Outlaw Shotgun',
    damage: 40,
    rangeMeters: 135,
    lateralReach: 0.3,
    knockback: 0.95,
    cooldownSec: 0.38,
    isRanged: true,
  },
  grenade: {
    id: 'grenade',
    name: 'Molotov / Frag',
    damage: 65,
    rangeMeters: 90,
    lateralReach: 0.65,
    knockback: 2.2,
    cooldownSec: 0.65,
    isRanged: true,
  },
};

export interface BikeSpec {
  id: BikeTierId;
  name: string;
  category: string;
  tier: number;
  topSpeedMph: number;
  accel: number;
  handling: number;
  maxArmor: number;
  meleeMultiplier: number;
  defaultWeapon: BikeWeaponId;
  weaponName: string;
  color: string;
  secondaryColor: string;
  accent: string;
  description: string;
}

export const BIKE_TIERS: Record<BikeTierId, BikeSpec> = {
  'royal-bullet': {
    id: 'royal-bullet',
    name: 'Royal Bullet 350',
    category: 'Classic Bullet',
    tier: 1,
    topSpeedMph: 138,
    accel: 60,
    handling: 2.45,
    maxArmor: 115,
    meleeMultiplier: 1.0,
    defaultWeapon: 'bat',
    weaponName: 'Baseball Bat',
    color: '#2F6F4E',
    secondaryColor: '#1C2421',
    accent: '#F59E0B',
    description: 'Sturdy single-cylinder classic cruiser. Reliable starter—hijack faster bikes to win!',
  },
  'baja-scrambler': {
    id: 'baja-scrambler',
    name: 'Baja Scrambler 450',
    category: 'Dirt Enduro',
    tier: 2,
    topSpeedMph: 154,
    accel: 78,
    handling: 2.95,
    maxArmor: 125,
    meleeMultiplier: 1.05,
    defaultWeapon: 'hockey',
    weaponName: 'Hockey Stick',
    color: '#EAB308',
    secondaryColor: '#1E293B',
    accent: '#FEF08A',
    description: 'Razor-sharp handling and explosive launch off traffic dodges.',
  },
  'iron-chopper': {
    id: 'iron-chopper',
    name: 'Iron Chopper 900',
    category: 'Heavy Cruiser',
    tier: 3,
    topSpeedMph: 168,
    accel: 70,
    handling: 2.2,
    maxArmor: 170,
    meleeMultiplier: 1.25,
    defaultWeapon: 'bat',
    weaponName: 'Spiked Bat',
    color: '#DC2626',
    secondaryColor: '#27272A',
    accent: '#F97316',
    description: 'Armored V-Twin brawler tank with extended chrome forks and +25% melee damage.',
  },
  'viper-gt': {
    id: 'viper-gt',
    name: 'Viper ZX-1000',
    category: 'Racing Superbike',
    tier: 4,
    topSpeedMph: 188,
    accel: 88,
    handling: 2.85,
    maxArmor: 135,
    meleeMultiplier: 1.1,
    defaultWeapon: 'gun',
    weaponName: 'Outlaw Shotgun',
    color: '#84CC16',
    secondaryColor: '#0F172A',
    accent: '#D9F99D',
    description: 'Full aerodynamic racing fairing built for 188 mph highway overtakes.',
  },
  'apex-phantom': {
    id: 'apex-phantom',
    name: 'Apex Turbine Y2K',
    category: 'Jet Superbike',
    tier: 5,
    topSpeedMph: 212,
    accel: 96,
    handling: 3.05,
    maxArmor: 160,
    meleeMultiplier: 1.2,
    defaultWeapon: 'gun',
    weaponName: 'Shotgun + Frags',
    color: '#0EA5E9',
    secondaryColor: '#090D16',
    accent: '#FACC15',
    description: 'Boss jet-turbine superbike tearing past 210 mph. Stun the Boss and jack it!',
  },
};

export interface BikeRacer {
  id: string;
  name: string;
  isPlayer: boolean;
  archetype?: BikeArchetype;
  bikeId: BikeTierId;
  weapon: BikeWeaponId;
  ammo: number;
  grenades: number;
  x: number; // -0.92 .. +0.92 road lateral position
  vx: number;
  distance: number; // meters along track (0 .. finishDistance)
  speedMph: number;
  armor: number;
  maxArmor: number;
  nitro: number; // 0 .. 100
  postJackBoostTimer: number; // Signature Jacked volatile nitro surge after hijacking!
  state: BikeMoveState;
  stateTimer: number;
  attackCooldown: number;
  windupTimer: number;
  windupSide: 'left' | 'right';
  hitFlashTimer: number;
  hijackTargetId?: string;
  finishedAtSec: number | null;
  kos: number;
  hijacks: number;
  stolenBikes: BikeTierId[];
}

export interface HighwayHazard {
  id: string;
  kind: 'sedan' | 'police' | 'truck' | 'boost';
  x: number;
  distance: number;
  speedMph: number;
  width: number;
  lengthMeters: number;
  color: string;
  triggered: boolean;
}

export interface RoadPickup {
  id: string;
  kind: 'bat' | 'hockey' | 'gun' | 'grenade' | 'nitro';
  x: number;
  distance: number;
  collected: boolean;
}

export type RoadsidePropKind =
  | 'house_motel'
  | 'house_gas'
  | 'house_ranch'
  | 'tree_pine'
  | 'tree_palm'
  | 'tree_cactus'
  | 'prop_rock'
  | 'prop_lamp'
  | 'prop_billboard';

export interface RoadsideProp {
  id: string;
  kind: RoadsidePropKind;
  distance: number;
  side: -1 | 1;
  offset: number;
  scale: number;
}

export interface BikeProjectile {
  id: string;
  kind: 'bullet' | 'grenade';
  ownerId: string;
  x: number;
  y: number; // height in meters (for arcing grenades!)
  vy: number;
  distance: number;
  speedMps: number;
  damage: number;
  lifeSec: number;
}

export interface ExplosionEffect {
  id: string;
  x: number;
  distance: number;
  lifeSec: number;
  maxLifeSec: number;
}

export interface FloatingCallout {
  id: string;
  text: string;
  color: string;
  x: number;
  distance: number;
  lifeSec: number;
  maxLifeSec: number;
}

export interface BikeInput {
  accelerate: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  nitro: boolean;
  strikeLeft: boolean;
  strikeRight: boolean;
  strikeAuto: boolean;
  fireGun: boolean;
  throwGrenade: boolean;
  hijack: boolean;
  selectWeapon?: BikeWeaponId | null;
}

export interface BikeEventFeedback {
  type:
    | 'hit'
    | 'ko'
    | 'hijack'
    | 'crash'
    | 'boost'
    | 'hurt'
    | 'finish'
    | 'shoot'
    | 'explosion'
    | 'pickup';
  actorName: string;
  detail?: string;
  weapon?: BikeWeaponId;
}

export interface BikeRaceState {
  phase: 'title' | 'playing' | 'paused' | 'gameover';
  raceMode: BikeRaceMode;
  difficulty: BikeDifficulty;
  finishDistance: number;
  elapsedSec: number;
  hitstopTimer: number;
  shakeTrauma: number;
  player: BikeRacer;
  rivals: BikeRacer[];
  hazards: HighwayHazard[];
  pickups: RoadPickup[];
  scenery: RoadsideProp[];
  projectiles: BikeProjectile[];
  explosions: ExplosionEffect[];
  callouts: FloatingCallout[];
  hijackCandidateId: string | null;
  placement: number;
  events: BikeEventFeedback[];
}

export const RACE_FINISH_METERS = 3000;
const HIJACK_MAX_DIST_METERS = 18;
const HIJACK_MAX_LATERAL = 0.5;

let nextDynamicSeq = 1;

/** Deterministic road curvature (-1 .. +1) shared by physics, 3D highway, and Route 66 Mini-Map */
export function getRoadCurveAt(distanceMeters: number): number {
  const s1 = Math.sin(distanceMeters * 0.004) * 0.65;
  const s2 = Math.sin(distanceMeters * 0.0098 + 1.1) * 0.35;
  return clamp(s1 + s2, -1, 1);
}

/** Deterministic rolling desert hill elevation (-1 .. +1) */
export function getRoadHillAt(distanceMeters: number): number {
  return Math.sin(distanceMeters * 0.008) * 0.65 + Math.cos(distanceMeters * 0.016) * 0.25;
}

function addCallout(
  state: BikeRaceState,
  text: string,
  color: string,
  x: number,
  distance: number
): void {
  state.callouts.push({
    id: `cal-${nextDynamicSeq++}`,
    text,
    color,
    x,
    distance,
    lifeSec: 1.0,
    maxLifeSec: 1.0,
  });
  if (state.callouts.length > 10) {
    state.callouts.shift();
  }
}

export function createInitialBikeRace(
  playerName = 'Outlaw-1',
  difficulty: BikeDifficulty = 'medium',
  rng: () => number = Math.random,
  raceMode: BikeRaceMode = 'race'
): BikeRaceState {
  const starter = BIKE_TIERS['royal-bullet'];
  const player: BikeRacer = {
    id: 'player',
    name: playerName,
    isPlayer: true,
    bikeId: 'royal-bullet',
    weapon: 'bat',
    ammo: 8,
    grenades: 3,
    x: 0,
    vx: 0,
    distance: 0,
    speedMph: 84,
    armor: starter.maxArmor,
    maxArmor: starter.maxArmor,
    nitro: 65,
    postJackBoostTimer: 0,
    state: 'cruising',
    stateTimer: 0,
    attackCooldown: 0,
    windupTimer: 0,
    windupSide: 'right',
    hitFlashTimer: 0,
    finishedAtSec: null,
    kos: 0,
    hijacks: 0,
    stolenBikes: [],
  };

  // 5 Distinct Gang Rivals riding progressively faster, visually distinct 3D bike classes!
  const rivalDefs: Array<{
    id: string;
    name: string;
    archetype: BikeArchetype;
    bikeId: BikeTierId;
    weapon: BikeWeaponId;
    x: number;
    distance: number;
  }> = [
    { id: 'r1', name: 'Dusty', archetype: 'speedster', bikeId: 'baja-scrambler', weapon: 'hockey', x: -0.44, distance: 34 },
    { id: 'r2', name: 'Crank', archetype: 'brawler', bikeId: 'iron-chopper', weapon: 'bat', x: 0.42, distance: 86 },
    { id: 'r3', name: 'Vex', archetype: 'speedster', bikeId: 'viper-gt', weapon: 'gun', x: -0.22, distance: 165 },
    { id: 'r4', name: 'Warden', archetype: 'blocker', bikeId: 'iron-chopper', weapon: 'hockey', x: 0.34, distance: 265 },
    { id: 'r5', name: 'Apex Boss', archetype: 'brawler', bikeId: 'apex-phantom', weapon: 'gun', x: 0, distance: 380 },
  ];

  const rivals: BikeRacer[] = rivalDefs.map((def) => {
    const spec = BIKE_TIERS[def.bikeId];
    return {
      id: def.id,
      name: def.name,
      isPlayer: false,
      archetype: def.archetype,
      bikeId: def.bikeId,
      weapon: def.weapon,
      ammo: 12,
      grenades: 2,
      x: def.x,
      vx: 0,
      distance: def.distance,
      speedMph: spec.topSpeedMph * 0.64,
      armor: spec.maxArmor,
      maxArmor: spec.maxArmor,
      nitro: 45,
      postJackBoostTimer: 0,
      state: 'cruising',
      stateTimer: 0,
      attackCooldown: 0,
      windupTimer: 0,
      windupSide: 'left',
      hitFlashTimer: 0,
      finishedAtSec: null,
      kos: 0,
      hijacks: 0,
      stolenBikes: [],
    };
  });

  // Highway Traffic: Muscle Cars, Flashing Police Cruisers, Semi-Trucks, and Nitro Pads
  const hazards: HighwayHazard[] = [];
  const lanes = [-0.66, -0.22, 0.22, 0.66];
  const sedanColors = ['#DC2626', '#2563EB', '#D97706', '#9333EA', '#059669'];
  let d = 160;
  let idx = 0;
  while (d < RACE_FINISH_METERS - 100) {
    const lane = lanes[Math.floor(rng() * lanes.length) % lanes.length];
    const mod = idx % 4;
    if (mod === 0) {
      hazards.push({
        id: `hz-${idx}`,
        kind: 'boost',
        x: lane,
        distance: d,
        speedMph: 0,
        width: 0.3,
        lengthMeters: 16,
        color: '#84CC16',
        triggered: false,
      });
    } else if (mod === 2) {
      hazards.push({
        id: `hz-${idx}`,
        kind: 'police',
        x: lane,
        distance: d,
        speedMph: 72,
        width: 0.26,
        lengthMeters: 12,
        color: '#1E293B',
        triggered: false,
      });
    } else {
      const isTruck = idx % 5 === 0;
      hazards.push({
        id: `hz-${idx}`,
        kind: isTruck ? 'truck' : 'sedan',
        x: lane,
        distance: d,
        speedMph: isTruck ? 48 : 64,
        width: isTruck ? 0.32 : 0.26,
        lengthMeters: isTruck ? 18 : 11,
        color: sedanColors[idx % sedanColors.length],
        triggered: false,
      });
    }
    d += 88 + Math.floor(rng() * 52);
    idx += 1;
  }

  // Weapon, Grenade & Nitro Pickups along the highway
  const pickups: RoadPickup[] = [];
  const pickupKinds: Array<RoadPickup['kind']> = ['gun', 'hockey', 'grenade', 'nitro', 'bat'];
  let pd = 95;
  let pidx = 0;
  while (pd < RACE_FINISH_METERS - 150) {
    const lane = lanes[(pidx + 1) % lanes.length];
    pickups.push({
      id: `pk-${pidx}`,
      kind: pickupKinds[pidx % pickupKinds.length],
      x: lane,
      distance: pd,
      collected: false,
    });
    pd += 155 + Math.floor(rng() * 60);
    pidx += 1;
  }

  // Rich 3D Roadside World along both sides of the canyon highway
  const scenery: RoadsideProp[] = [];
  let sIdx = 0;
  for (let sd = 14; sd < RACE_FINISH_METERS + 140; sd += 16) {
    if (sd % 48 === 14) {
      scenery.push({ id: `sc-${sIdx++}`, kind: 'prop_lamp', distance: sd, side: -1, offset: 1.15, scale: 1.0 });
      scenery.push({ id: `sc-${sIdx++}`, kind: 'prop_lamp', distance: sd + 24, side: 1, offset: 1.15, scale: 1.0 });
    }

    for (const side of [-1, 1] as const) {
      const slot = Math.floor((sd + (side === 1 ? 8 : 0)) / 16);
      const roll = (slot * 17 + (side === 1 ? 5 : 2)) % 12;

      let kind: RoadsidePropKind = 'tree_cactus';
      let offset = 1.55 + ((slot * 13) % 8) * 0.16;
      let scale = 1.0;

      if (roll === 0) {
        kind = 'house_motel';
        offset = 2.25;
        scale = 1.25;
      } else if (roll === 3) {
        kind = 'house_gas';
        offset = 2.3;
        scale = 1.25;
      } else if (roll === 6) {
        kind = 'house_ranch';
        offset = 2.15;
        scale = 1.2;
      } else if (roll === 9) {
        kind = 'prop_billboard';
        offset = 1.65;
        scale = 1.15;
      } else if (roll === 1 || roll === 7) {
        kind = 'tree_pine';
        offset = 1.55 + (roll % 3) * 0.25;
        scale = 1.15;
      } else if (roll === 4 || roll === 10) {
        kind = 'tree_palm';
        offset = 1.5 + (roll % 2) * 0.3;
        scale = 1.2;
      } else if (roll === 2 || roll === 8) {
        kind = 'tree_cactus';
        offset = 1.4 + (roll % 3) * 0.25;
        scale = 1.05;
      } else {
        kind = 'prop_rock';
        offset = 1.7 + (roll % 4) * 0.25;
        scale = 1.3;
      }

      scenery.push({
        id: `sc-${sIdx++}`,
        kind,
        distance: sd + (side === 1 ? 6 : 0),
        side,
        offset,
        scale,
      });
    }
  }

  return {
    phase: 'title',
    raceMode,
    difficulty,
    finishDistance: RACE_FINISH_METERS,
    elapsedSec: 0,
    hitstopTimer: 0,
    shakeTrauma: 0,
    player,
    rivals,
    hazards,
    pickups,
    scenery,
    projectiles: [],
    explosions: [],
    callouts: [],
    hijackCandidateId: null,
    placement: 6,
    events: [],
  };
}

export function canHijackRival(player: BikeRacer, rival: BikeRacer): boolean {
  if (rival.state === 'wrecked' || player.state === 'wrecked' || player.state === 'hijackLeap') {
    return false;
  }
  const distDelta = Math.abs(rival.distance - player.distance);
  const latDelta = Math.abs(rival.x - player.x);
  if (distDelta > HIJACK_MAX_DIST_METERS || latDelta > HIJACK_MAX_LATERAL) {
    return false;
  }
  return rival.armor <= rival.maxArmor * 0.65 || rival.state === 'staggered';
}

export function findHijackCandidate(player: BikeRacer, rivals: BikeRacer[]): BikeRacer | null {
  let best: BikeRacer | null = null;
  let bestDist = Infinity;
  for (const r of rivals) {
    if (!canHijackRival(player, r)) continue;
    const d = Math.hypot((r.distance - player.distance) * 0.1, r.x - player.x);
    if (d < bestDist) {
      bestDist = d;
      best = r;
    }
  }
  return best;
}

export function performBikeHijack(state: BikeRaceState): BikeRacer | null {
  const target = findHijackCandidate(state.player, state.rivals);
  if (!target) return null;

  const stolenBikeId = target.bikeId;
  const oldPlayerBike = state.player.bikeId;
  const stolenSpec = BIKE_TIERS[stolenBikeId];
  const oldSpec = BIKE_TIERS[oldPlayerBike];

  // Authentic Jacked Bike-Jacking: leap onto enemy machine + volatile post-jack Nitro Surge!
  state.player.bikeId = stolenBikeId;
  state.player.maxArmor = stolenSpec.maxArmor;
  state.player.armor = stolenSpec.maxArmor;
  state.player.ammo = Math.min(16, state.player.ammo + 4);
  state.player.grenades = Math.min(6, state.player.grenades + 1);
  state.player.nitro = Math.min(100, state.player.nitro + 55);
  state.player.postJackBoostTimer = 2.4;
  state.player.x = target.x;
  state.player.distance = Math.max(state.player.distance, target.distance + 4);
  state.player.speedMph = Math.max(state.player.speedMph + 30, stolenSpec.topSpeedMph * 0.98);
  state.player.state = 'hijackLeap';
  state.player.stateTimer = 0.45;
  state.player.hijacks += 1;
  if (!state.player.stolenBikes.includes(stolenBikeId)) {
    state.player.stolenBikes.push(stolenBikeId);
  }

  target.bikeId = oldPlayerBike;
  target.maxArmor = oldSpec.maxArmor;
  target.armor = oldSpec.maxArmor;
  target.state = 'wrecked';
  target.stateTimer = 1.65;
  target.speedMph = Math.max(35, target.speedMph * 0.35);
  target.x = clamp(target.x + (target.x >= 0 ? 0.35 : -0.35), -0.9, 0.9);
  target.hitFlashTimer = 0.2;

  state.hitstopTimer = 0.065;
  state.shakeTrauma = Math.min(1, state.shakeTrauma + 0.8);
  addCallout(
    state,
    `JACKED ${stolenSpec.name.toUpperCase()} (${stolenSpec.topSpeedMph} MPH)!`,
    '#84CC16',
    state.player.x,
    state.player.distance + 6
  );
  state.events.push({
    type: 'hijack',
    actorName: state.player.name,
    detail: stolenSpec.name,
  });
  return target;
}

export function performGunFire(state: BikeRaceState): boolean {
  const player = state.player;
  if (player.attackCooldown > 0 || player.state === 'wrecked' || player.state === 'hijackLeap') {
    return false;
  }

  if (player.ammo <= 0) {
    addCallout(state, 'OUT OF SHELLS!', '#F97316', player.x, player.distance + 4);
    player.weapon = 'bat';
    return false;
  }

  const spec = WEAPON_SPECS.gun;
  player.ammo -= 1;
  player.attackCooldown = spec.cooldownSec;
  player.state = 'shoot';
  player.stateTimer = 0.24;
  state.shakeTrauma = Math.min(1, state.shakeTrauma + 0.26);

  state.projectiles.push({
    id: `prj-${nextDynamicSeq++}`,
    kind: 'bullet',
    ownerId: player.id,
    x: player.x,
    y: 1.15,
    vy: 0,
    distance: player.distance + 4,
    speedMps: 195,
    damage: spec.damage,
    lifeSec: 0.78,
  });

  state.events.push({
    type: 'shoot',
    actorName: player.name,
    weapon: 'gun',
  });
  return true;
}

export function performGrenadeThrow(state: BikeRaceState): boolean {
  const player = state.player;
  if (player.attackCooldown > 0 || player.state === 'wrecked' || player.state === 'hijackLeap') {
    return false;
  }

  if (player.grenades <= 0) {
    addCallout(state, 'NO GRENADES LEFT!', '#F97316', player.x, player.distance + 4);
    player.weapon = 'bat';
    return false;
  }

  const spec = WEAPON_SPECS.grenade;
  player.grenades -= 1;
  player.attackCooldown = spec.cooldownSec;
  player.state = 'throwGrenade';
  player.stateTimer = 0.28;

  // Arcing Molotov / Frag thrown forward down the highway
  state.projectiles.push({
    id: `grd-${nextDynamicSeq++}`,
    kind: 'grenade',
    ownerId: player.id,
    x: player.x,
    y: 1.5,
    vy: 9.5,
    distance: player.distance + 3,
    speedMps: player.speedMph * 0.447 + 44,
    damage: spec.damage,
    lifeSec: 1.05,
  });

  addCallout(state, 'FIRE IN THE HOLE!', '#F97316', player.x, player.distance + 6);
  return true;
}

function applyHitToRival(
  state: BikeRaceState,
  target: BikeRacer,
  damage: number,
  knockback: number,
  weapon: BikeWeaponId
): void {
  const player = state.player;
  target.armor = Math.max(0, target.armor - damage);
  target.hitFlashTimer = 0.16;
  target.vx += (target.x >= player.x ? 1 : -1) * knockback;
  target.speedMph = Math.max(46, target.speedMph - 16);

  state.hitstopTimer = 0.04;
  state.shakeTrauma = Math.min(1, state.shakeTrauma + 0.4);

  if (target.armor <= 0) {
    target.state = 'wrecked';
    target.stateTimer = 1.65;
    target.speedMph = 30;
    target.armor = target.maxArmor;
    player.kos += 1;
    player.nitro = Math.min(100, player.nitro + 34);
    addCallout(state, `WRECKED ${target.name.toUpperCase()}!`, '#F97316', target.x, target.distance + 4);
    state.events.push({
      type: 'ko',
      actorName: player.name,
      detail: target.name,
      weapon,
    });
  } else {
    target.state = 'staggered';
    target.stateTimer = 1.2;
    player.nitro = Math.min(100, player.nitro + 14);
    const label =
      weapon === 'grenade'
        ? `-${damage} BOOM!`
        : weapon === 'gun'
          ? `-${damage} BLAST!`
          : weapon === 'hockey'
            ? `-${damage} SLAPSHOT!`
            : `-${damage} BAT SMASH!`;
    addCallout(state, label, '#FACC15', target.x, target.distance + 4);
    state.events.push({
      type: 'hit',
      actorName: player.name,
      detail: target.name,
      weapon,
    });
  }
}

export function performPlayerStrike(
  state: BikeRaceState,
  side: 'left' | 'right' | 'auto'
): BikeRacer | null {
  const player = state.player;
  if (player.attackCooldown > 0 || player.state === 'wrecked' || player.state === 'hijackLeap') {
    return null;
  }

  if (player.weapon === 'gun' && side === 'auto' && player.ammo > 0) {
    performGunFire(state);
    return null;
  }
  if (player.weapon === 'grenade' && side === 'auto' && player.grenades > 0) {
    performGrenadeThrow(state);
    return null;
  }

  const weaponId: BikeWeaponId =
    player.weapon === 'hockey' ? 'hockey' : 'bat';
  const wSpec = WEAPON_SPECS[weaponId];

  let resolvedSide: 'left' | 'right' = side === 'auto' ? 'right' : side;
  let target: BikeRacer | null = null;
  let closestScore = Infinity;

  for (const r of state.rivals) {
    if (r.state === 'wrecked') continue;
    const distDelta = Math.abs(r.distance - player.distance);
    const dx = r.x - player.x;
    if (distDelta > wSpec.rangeMeters || Math.abs(dx) > wSpec.lateralReach) continue;

    if (side === 'left' && dx > 0.1) continue;
    if (side === 'right' && dx < -0.1) continue;

    const score = distDelta + Math.abs(dx) * 15;
    if (score < closestScore) {
      closestScore = score;
      target = r;
      if (side === 'auto') {
        resolvedSide = dx < 0 ? 'left' : 'right';
      }
    }
  }

  player.attackCooldown = wSpec.cooldownSec;
  player.state = resolvedSide === 'left' ? 'attackLeft' : 'attackRight';
  player.stateTimer = 0.26;

  if (!target) {
    return null;
  }

  const bikeSpec = BIKE_TIERS[player.bikeId];
  const dmg = Math.round(wSpec.damage * bikeSpec.meleeMultiplier);
  applyHitToRival(state, target, dmg, wSpec.knockback * bikeSpec.meleeMultiplier, weaponId);
  return target;
}

export function stepBikeRace(
  state: BikeRaceState,
  input: BikeInput,
  rawDtSec: number
): void {
  state.events = [];
  if (state.phase !== 'playing') return;

  const dt = Math.min(Math.max(rawDtSec, 0), 0.05);
  state.shakeTrauma = Math.max(0, state.shakeTrauma - dt * 2.5);

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return;
  }

  state.elapsedSec += dt;
  const player = state.player;
  const pSpec = BIKE_TIERS[player.bikeId];

  if (input.selectWeapon) {
    player.weapon = input.selectWeapon;
  }

  player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  player.hitFlashTimer = Math.max(0, player.hitFlashTimer - dt);
  player.postJackBoostTimer = Math.max(0, player.postJackBoostTimer - dt);
  if (player.stateTimer > 0) {
    player.stateTimer = Math.max(0, player.stateTimer - dt);
    if (player.stateTimer === 0 && player.state !== 'cruising') {
      player.state = 'cruising';
    }
  }

  // One-shot combat, gunfire, grenade & hijack actions
  if (input.hijack) {
    performBikeHijack(state);
  } else if (input.throwGrenade) {
    player.weapon = 'grenade';
    performGrenadeThrow(state);
  } else if (input.fireGun) {
    player.weapon = 'gun';
    performGunFire(state);
  } else if (input.strikeLeft) {
    performPlayerStrike(state, 'left');
  } else if (input.strikeRight) {
    performPlayerStrike(state, 'right');
  } else if (input.strikeAuto) {
    performPlayerStrike(state, 'auto');
  }

  // Player longitudinal throttle / nitro wheelie / post-jack volatile boost / auto-cruise
  const postJackSurge = player.postJackBoostTimer > 0;
  const usingNitro = (input.nitro && player.nitro > 4 && player.state !== 'wrecked') || postJackSurge;
  const maxSpd = pSpec.topSpeedMph + (usingNitro ? 42 : 0);

  if (player.state === 'wrecked') {
    player.speedMph = Math.max(42, player.speedMph - 75 * dt);
  } else if (input.brake) {
    player.speedMph = Math.max(58, player.speedMph - 115 * dt);
  } else {
    const targetCruise = input.accelerate || usingNitro ? maxSpd : pSpec.topSpeedMph * 0.8;
    const accelRate = usingNitro ? pSpec.accel * 2.0 : pSpec.accel;
    if (player.speedMph < targetCruise) {
      player.speedMph = Math.min(targetCruise, player.speedMph + accelRate * dt);
    } else {
      player.speedMph = Math.max(targetCruise, player.speedMph - 42 * dt);
    }
  }

  if (usingNitro) {
    if (!postJackSurge) {
      player.nitro = Math.max(0, player.nitro - 25 * dt);
    }
    if (player.state === 'cruising') player.state = 'nitro';
  } else {
    player.nitro = Math.min(100, player.nitro + 6 * dt);
    if (player.state === 'nitro') player.state = 'cruising';
  }

  // Lateral steering + centrifugal curve pull
  const steerDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const curvePull = -getRoadCurveAt(player.distance) * (player.speedMph / 195) * 0.38;
  if (player.state !== 'wrecked') {
    player.vx += (steerDir * pSpec.handling * 6.8 + curvePull) * dt;
  }
  player.vx *= Math.exp(-8.5 * dt);
  player.x = clamp(player.x + player.vx * dt, -0.92, 0.92);

  player.distance += player.speedMph * 0.447 * dt;

  // Step Projectiles (Shotgun slugs + Arcing Molotov/Frag Grenades!)
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const prj = state.projectiles[i];
    prj.distance += prj.speedMps * dt;
    prj.lifeSec -= dt;

    if (prj.kind === 'grenade') {
      prj.vy -= 22 * dt;
      prj.y += prj.vy * dt;
      const hitGround = prj.y <= 0.15 || prj.lifeSec <= 0;
      let directHit = false;
      for (const r of state.rivals) {
        if (r.state === 'wrecked') continue;
        if (Math.abs(r.distance - prj.distance) < 10 && Math.abs(r.x - prj.x) < 0.4) {
          directHit = true;
          break;
        }
      }
      if (hitGround || directHit) {
        // Area blast damages & staggers all rivals within blast radius!
        state.explosions.push({
          id: `exp-${nextDynamicSeq++}`,
          x: prj.x,
          distance: prj.distance,
          lifeSec: 0.48,
          maxLifeSec: 0.48,
        });
        state.shakeTrauma = Math.min(1, state.shakeTrauma + 0.55);
        state.events.push({ type: 'explosion', actorName: player.name, weapon: 'grenade' });
        for (const r of state.rivals) {
          if (r.state === 'wrecked') continue;
          if (Math.abs(r.distance - prj.distance) < 22 && Math.abs(r.x - prj.x) < 0.72) {
            applyHitToRival(state, r, prj.damage, WEAPON_SPECS.grenade.knockback, 'grenade');
          }
        }
        state.projectiles.splice(i, 1);
      }
      continue;
    }

    // Bullet hit check
    let hit = false;
    for (const r of state.rivals) {
      if (r.state === 'wrecked') continue;
      if (Math.abs(r.distance - prj.distance) < 12 && Math.abs(r.x - prj.x) < 0.35) {
        applyHitToRival(state, r, prj.damage, WEAPON_SPECS.gun.knockback, 'gun');
        hit = true;
        break;
      }
    }
    if (hit || prj.lifeSec <= 0) {
      state.projectiles.splice(i, 1);
    }
  }

  // Decay explosions
  for (let i = state.explosions.length - 1; i >= 0; i--) {
    state.explosions[i].lifeSec -= dt;
    if (state.explosions[i].lifeSec <= 0) state.explosions.splice(i, 1);
  }

  // Step Pickups
  for (const pk of state.pickups) {
    if (pk.collected) continue;
    const distDiff = Math.abs(pk.distance - player.distance);
    const latDiff = Math.abs(pk.x - player.x);
    if (distDiff < 9 && latDiff < 0.3) {
      pk.collected = true;
      if (pk.kind === 'nitro') {
        player.nitro = Math.min(100, player.nitro + 42);
        player.speedMph = Math.min(pSpec.topSpeedMph + 44, player.speedMph + 24);
        addCallout(state, '+42 NITRO!', '#84CC16', player.x, player.distance + 5);
      } else if (pk.kind === 'gun') {
        player.weapon = 'gun';
        player.ammo = Math.min(16, player.ammo + 6);
        addCallout(state, 'SHOTGUN +6 SHELLS!', '#F97316', player.x, player.distance + 5);
      } else if (pk.kind === 'grenade') {
        player.weapon = 'grenade';
        player.grenades = Math.min(6, player.grenades + 2);
        addCallout(state, '+2 MOLOTOV FRAGS!', '#EF4444', player.x, player.distance + 5);
      } else if (pk.kind === 'hockey') {
        player.weapon = 'hockey';
        addCallout(state, 'HOCKEY STICK!', '#38BDF8', player.x, player.distance + 5);
      } else {
        player.weapon = 'bat';
        addCallout(state, 'SLUGGER BAT!', '#FACC15', player.x, player.distance + 5);
      }
      state.events.push({ type: 'pickup', actorName: player.name, detail: pk.kind });
    }
  }

  // Step Highway Hazards & Traffic Collisions
  for (const hz of state.hazards) {
    if (hz.speedMph > 0) {
      hz.distance += hz.speedMph * 0.447 * dt;
    }
    const distDiff = Math.abs(hz.distance - player.distance);
    const latDiff = Math.abs(hz.x - player.x);

    if (hz.kind === 'boost') {
      if (!hz.triggered && distDiff < 9 && latDiff < 0.28) {
        hz.triggered = true;
        player.nitro = Math.min(100, player.nitro + 30);
        player.speedMph = Math.min(pSpec.topSpeedMph + 42, player.speedMph + 28);
        addCallout(state, 'TURBO BOOST!', '#84CC16', player.x, player.distance + 5);
        state.events.push({ type: 'boost', actorName: player.name });
      }
    } else if (distDiff < hz.lengthMeters * 0.52 && latDiff < hz.width * 0.72 && player.state !== 'wrecked') {
      hz.distance -= 28;
      player.armor = Math.max(12, player.armor - 20);
      player.speedMph = Math.max(52, player.speedMph * 0.54);
      player.state = 'staggered';
      player.stateTimer = 0.6;
      player.hitFlashTimer = 0.16;
      player.vx = (player.x >= hz.x ? 1 : -1) * 1.45;
      state.shakeTrauma = Math.min(1, state.shakeTrauma + 0.6);
      addCallout(state, 'TRAFFIC CRASH!', '#EF4444', player.x, player.distance + 4);
      state.events.push({ type: 'crash', actorName: player.name });
    }
  }

  // Step 5 Distinct Gang Rivals
  const diffScale = state.difficulty === 'hard' ? 1.07 : state.difficulty === 'easy' ? 0.87 : 0.97;
  for (const r of state.rivals) {
    const rSpec = BIKE_TIERS[r.bikeId];
    r.attackCooldown = Math.max(0, r.attackCooldown - dt);
    r.hitFlashTimer = Math.max(0, r.hitFlashTimer - dt);

    if (r.stateTimer > 0) {
      r.stateTimer = Math.max(0, r.stateTimer - dt);
      if (r.stateTimer === 0) r.state = 'cruising';
    }

    if (r.state === 'wrecked') {
      r.speedMph = Math.max(36, r.speedMph - 60 * dt);
      r.distance += r.speedMph * 0.447 * dt;
      continue;
    }

    const gap = r.distance - player.distance;
    const rubberBand = gap > 220 ? 0.85 : gap < -130 ? 1.13 : 1;
    const desiredSpd = rSpec.topSpeedMph * 0.84 * diffScale * rubberBand;
    r.speedMph += (desiredSpd - r.speedMph) * Math.min(1, dt * 2.2);
    r.distance += r.speedMph * 0.447 * dt;

    if (r.archetype === 'brawler') {
      if (Math.abs(gap) < 38) {
        const sideOffset = r.x >= player.x ? 0.29 : -0.29;
        const targetX = clamp(player.x + sideOffset, -0.84, 0.84);
        r.vx += (targetX - r.x) * 3.4 * dt;

        if (
          Math.abs(gap) < 12 &&
          Math.abs(r.x - player.x) < 0.38 &&
          r.attackCooldown <= 0 &&
          r.windupTimer <= 0 &&
          state.elapsedSec > 3
        ) {
          r.windupTimer = 0.48;
          r.windupSide = player.x < r.x ? 'left' : 'right';
          r.state = 'windup';
          r.stateTimer = 0.48;
        }
      }
    } else if (r.archetype === 'blocker') {
      if (gap > 5 && gap < 65) {
        r.vx += (player.x - r.x) * 2.4 * dt;
      }
    } else {
      const waveX = Math.sin(state.elapsedSec * 1.4 + r.distance * 0.01) * 0.65;
      r.vx += (waveX - r.x) * 2.2 * dt;
    }

    if (r.windupTimer > 0) {
      r.windupTimer = Math.max(0, r.windupTimer - dt);
      if (r.windupTimer === 0) {
        r.attackCooldown = 2.4;
        r.state = r.windupSide === 'left' ? 'attackLeft' : 'attackRight';
        r.stateTimer = 0.25;
        if (
          Math.abs(r.distance - player.distance) < 13 &&
          Math.abs(r.x - player.x) < 0.4 &&
          player.state !== 'hijackLeap'
        ) {
          player.armor = Math.max(8, player.armor - 15);
          player.hitFlashTimer = 0.14;
          player.vx += (player.x >= r.x ? 1 : -1) * 0.95;
          state.shakeTrauma = Math.min(1, state.shakeTrauma + 0.32);
          state.events.push({ type: 'hurt', actorName: r.name });
        }
      }
    }

    r.vx *= Math.exp(-6.5 * dt);
    r.x = clamp(r.x + r.vx * dt, -0.88, 0.88);

    if (r.finishedAtSec === null && r.distance >= state.finishDistance) {
      r.finishedAtSec = state.elapsedSec;
    }
  }

  for (let i = state.callouts.length - 1; i >= 0; i--) {
    state.callouts[i].lifeSec -= dt;
    if (state.callouts[i].lifeSec <= 0) state.callouts.splice(i, 1);
  }

  const cand = findHijackCandidate(player, state.rivals);
  state.hijackCandidateId = cand ? cand.id : null;

  const aheadCount = state.rivals.filter((r) => r.distance > player.distance).length;
  state.placement = aheadCount + 1;

  if (player.distance >= state.finishDistance) {
    player.distance = state.finishDistance;
    player.finishedAtSec = state.elapsedSec;
    state.phase = 'gameover';
    state.events.push({
      type: 'finish',
      actorName: player.name,
      detail: String(state.placement),
    });
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
