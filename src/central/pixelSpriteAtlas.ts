import type { BikeTierId } from '../game/bikeEngine';

export type WeaponKind = 'bat' | 'hockey' | 'gun' | 'grenade';

export type BikePose =
  | 'center'
  | 'leanLeft'
  | 'leanRight'
  | 'wheelie'
  | 'attackLeft'
  | 'attackRight'
  | 'shoot'
  | 'wrecked';

export type ScenerySpriteId =
  | 'house_motel'
  | 'house_gas'
  | 'house_ranch'
  | 'tree_pine'
  | 'tree_palm'
  | 'tree_cactus'
  | 'prop_rock'
  | 'prop_lamp'
  | 'prop_billboard';

export type TrafficSpriteId = 'car_muscle' | 'car_police_a' | 'car_police_b' | 'truck_semi';

export type PickupSpriteId = 'pickup_bat' | 'pickup_hockey' | 'pickup_gun' | 'pickup_grenade' | 'pickup_nitro';

interface BikePalette {
  body: string;
  bodyDark: string;
  bodyLight: string;
  accent: string;
  jacket: string;
  jacketTrim: string;
  helmet: string;
  visor: string;
}

const BIKE_PALETTES: Record<BikeTierId, BikePalette> = {
  'royal-bullet': {
    body: '#2F6F4E',
    bodyDark: '#1C4530',
    bodyLight: '#6EE7B7',
    accent: '#F59E0B',
    jacket: '#27272A',
    jacketTrim: '#F59E0B',
    helmet: '#1F2937',
    visor: '#F59E0B',
  },
  'baja-scrambler': {
    body: '#EAB308',
    bodyDark: '#A16207',
    bodyLight: '#FEF08A',
    accent: '#F97316',
    jacket: '#1E293B',
    jacketTrim: '#EAB308',
    helmet: '#EAB308',
    visor: '#0F172A',
  },
  'iron-chopper': {
    body: '#DC2626',
    bodyDark: '#7F1D1D',
    bodyLight: '#FCA5A5',
    accent: '#F97316',
    jacket: '#3F2317',
    jacketTrim: '#DC2626',
    helmet: '#991B1B',
    visor: '#FACC15',
  },
  'viper-gt': {
    body: '#84CC16',
    bodyDark: '#3F6212',
    bodyLight: '#D9F99D',
    accent: '#22D3EE',
    jacket: '#18181B',
    jacketTrim: '#84CC16',
    helmet: '#84CC16',
    visor: '#09090B',
  },
  'apex-phantom': {
    body: '#0EA5E9',
    bodyDark: '#0369A1',
    bodyLight: '#BAE6FD',
    accent: '#FACC15',
    jacket: '#0F172A',
    jacketTrim: '#38BDF8',
    helmet: '#F8FAFC',
    visor: '#FACC15',
  },
};

function makePixelCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawBikeSprite(
  tier: BikeTierId,
  pose: BikePose,
  weapon: WeaponKind,
  isPlayer: boolean,
  hitFlash: boolean
): HTMLCanvasElement {
  const W = 64;
  const H = 64;
  const [c, ctx] = makePixelCanvas(W, H);
  const pal = BIKE_PALETTES[tier];

  const col = (hex: string) => (hitFlash ? '#FFFFFF' : hex);
  const cx = 32;

  if (pose === 'wrecked') {
    // Tumbled sparking motorcycle + flying helmet
    px(ctx, 14, 42, 34, 10, col('#111827'));
    px(ctx, 16, 44, 12, 6, col(pal.bodyDark));
    px(ctx, 28, 43, 16, 7, col(pal.body));
    px(ctx, 12, 45, 7, 8, '#09090B');
    px(ctx, 44, 44, 7, 8, '#09090B');
    // Flying helmet
    px(ctx, 38, 22, 10, 9, col(pal.helmet));
    px(ctx, 40, 25, 6, 3, col(pal.visor));
    // Bright pixel sparks
    px(ctx, 20, 36, 3, 3, '#FACC15');
    px(ctx, 34, 34, 3, 3, '#F97316');
    px(ctx, 26, 30, 2, 2, '#FEF08A');
    return c;
  }

  const leanX = pose === 'leanLeft' ? -4 : pose === 'leanRight' ? 4 : 0;
  const liftY = pose === 'wheelie' ? -6 : 0;

  // 1. Ground shadow ellipse (pixelated)
  px(ctx, cx - 12, 57, 24, 4, 'rgba(0,0,0,0.45)');
  px(ctx, cx - 9, 56, 18, 6, 'rgba(0,0,0,0.32)');

  // 2. Fat Rear Tire with center tread pixels
  const tireX = cx - 6 + Math.round(leanX * 0.25);
  const tireY = 39 + Math.round(liftY * 0.2);
  px(ctx, tireX - 1, tireY, 14, 19, '#050608'); // outline
  px(ctx, tireX, tireY + 1, 12, 17, '#18181B');
  px(ctx, tireX + 2, tireY + 2, 8, 15, '#27272A');
  // Animated tire tread blocks
  px(ctx, tireX + 4, tireY + 3, 4, 2, '#3F3F46');
  px(ctx, tireX + 4, tireY + 8, 4, 2, '#3F3F46');
  px(ctx, tireX + 4, tireY + 13, 4, 2, '#3F3F46');

  // 3. Twin Chrome Exhaust Pipes + Glowing Heat Tips
  const exY = 43 + liftY;
  px(ctx, cx - 12 + Math.round(leanX * 0.35), exY, 5, 11, '#09090B');
  px(ctx, cx - 11 + Math.round(leanX * 0.35), exY + 1, 3, 9, '#CBD5E1');
  px(ctx, cx - 11 + Math.round(leanX * 0.35), exY + 8, 3, 2, pose === 'wheelie' ? '#84CC16' : '#F97316');

  px(ctx, cx + 7 + Math.round(leanX * 0.35), exY, 5, 11, '#09090B');
  px(ctx, cx + 8 + Math.round(leanX * 0.35), exY + 1, 3, 9, '#CBD5E1');
  px(ctx, cx + 8 + Math.round(leanX * 0.35), exY + 8, 3, 2, pose === 'wheelie' ? '#84CC16' : '#F97316');

  // Wheelie / Nitro twin flame plumes
  if (pose === 'wheelie') {
    px(ctx, cx - 11, exY + 11, 4, 6, '#84CC16');
    px(ctx, cx - 10, exY + 12, 2, 8, '#ECFCCB');
    px(ctx, cx + 7, exY + 11, 4, 6, '#84CC16');
    px(ctx, cx + 8, exY + 12, 2, 8, '#ECFCCB');
  }

  // 4. Sculpted Motorcycle Chassis, Tail Cowl & Fairing
  const bodyX = cx + Math.round(leanX * 0.55);
  const bodyY = 26 + liftY;
  // Dark outline
  px(ctx, bodyX - 11, bodyY + 4, 22, 16, '#09090B');
  px(ctx, bodyX - 9, bodyY + 1, 18, 19, '#09090B');
  // Main shaded body fairing
  px(ctx, bodyX - 10, bodyY + 5, 20, 14, col(pal.bodyDark));
  px(ctx, bodyX - 8, bodyY + 2, 16, 15, col(pal.body));
  px(ctx, bodyX - 4, bodyY + 3, 8, 12, col(pal.bodyLight));
  // Center racing accent stripe
  px(ctx, bodyX - 2, bodyY + 2, 4, 11, col(pal.accent));
  // Glowing red rear tail brake light & license plate
  px(ctx, bodyX - 6, bodyY + 13, 12, 3, '#EF4444');
  px(ctx, bodyX - 4, bodyY + 14, 8, 1, '#FCA5A5');
  px(ctx, bodyX - 3, bodyY + 17, 6, 3, '#F8FAFC');
  px(ctx, bodyX - 2, bodyY + 18, 4, 1, '#1E293B');

  // 5. Wide Chrome Handlebars + Handguards + Side Mirrors
  const barX = cx + Math.round(leanX * 0.85);
  const barY = 23 + liftY;
  px(ctx, barX - 16, barY, 32, 3, '#09090B');
  px(ctx, barX - 15, barY + 1, 30, 1, '#E2E8F0');
  // Rubber grips
  px(ctx, barX - 17, barY, 4, 3, '#18181B');
  px(ctx, barX + 13, barY, 4, 3, '#18181B');
  // Mirrors
  px(ctx, barX - 15, barY - 3, 4, 2, '#94A3B8');
  px(ctx, barX + 11, barY - 3, 4, 2, '#94A3B8');

  // 6. Rider Boots & Legs gripping fuel tank
  px(ctx, bodyX - 11, bodyY + 10, 4, 9, '#1E293B');
  px(ctx, bodyX + 7, bodyY + 10, 4, 9, '#1E293B');
  px(ctx, bodyX - 12, bodyY + 17, 5, 4, '#09090B'); // Left boot
  px(ctx, bodyX + 7, bodyY + 17, 5, 4, '#09090B');  // Right boot

  // 7. Rider Torso (Leather Jacket + V-Stripe + Shoulder Pads)
  const torsoX = cx + leanX;
  const torsoY = 16 + liftY;
  px(ctx, torsoX - 10, torsoY, 20, 16, '#09090B'); // outline
  px(ctx, torsoX - 9, torsoY + 1, 18, 14, col(pal.jacket));
  // Shoulder highlights
  px(ctx, torsoX - 9, torsoY + 1, 5, 4, col(pal.jacketTrim));
  px(ctx, torsoX + 4, torsoY + 1, 5, 4, col(pal.jacketTrim));
  // Back emblem / racing chevron
  px(ctx, torsoX - 4, torsoY + 5, 8, 2, col(isPlayer ? '#84CC16' : pal.accent));
  px(ctx, torsoX - 2, torsoY + 7, 4, 3, col(isPlayer ? '#D9F99D' : pal.bodyLight));

  // Rider Arms reaching to handlebars (unless swinging weapon!)
  if (pose !== 'attackLeft') {
    px(ctx, torsoX - 14, torsoY + 3, 6, 7, col(pal.jacket));
    px(ctx, barX - 15, barY, 4, 4, '#27272A');
  }
  if (pose !== 'attackRight' && pose !== 'shoot') {
    px(ctx, torsoX + 8, torsoY + 3, 6, 7, col(pal.jacket));
    px(ctx, barX + 11, barY, 4, 4, '#27272A');
  }

  // 8. Rider Full-Face Helmet + Glossy Specular Highlight
  const headX = torsoX;
  const headY = 6 + liftY;
  px(ctx, headX - 7, headY, 14, 12, '#09090B');
  px(ctx, headX - 6, headY + 1, 12, 10, col(isPlayer ? '#84CC16' : pal.helmet));
  px(ctx, headX - 4, headY + 2, 8, 3, col(isPlayer ? '#D9F99D' : '#FFFFFF')); // crown shine
  px(ctx, headX - 5, headY + 5, 10, 3, col(pal.visor)); // wrap-around visor band
  px(ctx, headX - 2, headY + 9, 4, 2, '#09090B'); // neck guard

  // 9. Situational Pixel-Art Weapons in Action!
  if (pose === 'attackLeft' || pose === 'attackRight') {
    const dir = pose === 'attackLeft' ? -1 : 1;
    // Extended swinging arm
    px(ctx, torsoX + (dir === 1 ? 8 : -16), torsoY + 2, 8, 5, col(pal.jacket));
    px(ctx, torsoX + (dir === 1 ? 15 : -19), torsoY + 2, 4, 4, col(pal.jacketTrim));

    if (weapon === 'bat') {
      // Wooden Baseball Bat swinging wide with motion blur arc
      for (let i = 0; i < 16; i++) {
        const bx = torsoX + dir * (16 + i);
        const by = torsoY + 3 - Math.floor(i * 0.45);
        const thick = i > 8 ? 4 : 2;
        px(ctx, bx, by, 2, thick, i < 4 ? '#18181B' : i > 11 ? '#FDE68A' : '#D97706');
      }
      // Crisp white/gold swing motion swoosh
      px(ctx, torsoX + dir * 24, torsoY - 8, 6, 2, '#FEF08A');
      px(ctx, torsoX + dir * 28, torsoY - 4, 4, 2, '#FFFFFF');
    } else if (weapon === 'hockey') {
      // Long-reach Curved Hockey Stick with white taped blade!
      for (let i = 0; i < 18; i++) {
        const hx = torsoX + dir * (15 + i);
        const hy = torsoY + 4 - Math.floor(i * 0.35);
        px(ctx, hx, hy, 2, 2, i % 4 === 0 ? '#EF4444' : '#E2E8F0');
      }
      // Curved blade at tip
      const tipX = torsoX + dir * 32;
      const tipY = torsoY - 3;
      px(ctx, tipX, tipY, 5, 3, '#F8FAFC');
      px(ctx, tipX + dir * 2, tipY + 3, 4, 3, '#1E293B');
      px(ctx, tipX + dir * 1, tipY - 3, 4, 2, '#38BDF8');
    } else {
      // Gun pistol-whip / side blast
      const gx = torsoX + (dir === 1 ? 17 : -29);
      px(ctx, gx, torsoY + 2, 12, 4, '#334155');
      px(ctx, gx + (dir === 1 ? 0 : 8), torsoY + 4, 4, 4, '#78350F');
      px(ctx, gx + (dir === 1 ? 11 : -6), torsoY, 6, 6, '#FACC15');
    }
  } else if (pose === 'shoot') {
    // Forward / angled Shotgun Blast with vivid pixel muzzle flash!
    px(ctx, torsoX + 8, torsoY + 1, 9, 4, col(pal.jacket));
    px(ctx, torsoX + 15, torsoY - 2, 4, 10, '#475569'); // steel barrel
    px(ctx, torsoX + 16, torsoY - 3, 2, 8, '#CBD5E1');
    // Pixel muzzle flash star
    px(ctx, torsoX + 13, torsoY - 10, 8, 8, '#F97316');
    px(ctx, torsoX + 15, torsoY - 12, 4, 11, '#FACC15');
    px(ctx, torsoX + 16, torsoY - 8, 2, 4, '#FFFFFF');
  }

  return c;
}

function drawWeaponIcon(weapon: WeaponKind): HTMLCanvasElement {
  const [c, ctx] = makePixelCanvas(32, 32);
  if (weapon === 'bat') {
    // Diagonal HD Pixel Baseball Bat
    for (let i = 0; i < 22; i++) {
      const x = 5 + i;
      const y = 26 - i;
      const thick = i < 6 ? 2 : i < 13 ? 3 : 5;
      const color = i < 6 ? '#1E293B' : i % 3 === 0 ? '#B45309' : '#F59E0B';
      px(ctx, x - 1, y - 1, thick + 2, thick + 2, '#09090B');
      px(ctx, x, y, thick, thick, color);
      if (i > 12) px(ctx, x + 1, y, 1, 2, '#FEF08A');
    }
  } else if (weapon === 'hockey') {
    // Diagonal HD Pixel Hockey Stick with curved taped blade
    for (let i = 0; i < 20; i++) {
      const x = 25 - i;
      const y = 5 + i;
      px(ctx, x - 1, y - 1, 4, 4, '#09090B');
      px(ctx, x, y, 2, 2, i % 4 === 0 ? '#EF4444' : '#CBD5E1');
    }
    // Curved hockey blade at bottom-left
    px(ctx, 4, 24, 11, 5, '#09090B');
    px(ctx, 5, 25, 9, 3, '#F8FAFC');
    px(ctx, 7, 25, 2, 3, '#1E293B');
    px(ctx, 11, 25, 2, 3, '#1E293B');
  } else if (weapon === 'grenade') {
    // Pixel Molotov / Tactical Frag Grenade with lit fuse spark!
    // Lit spark flame on top
    px(ctx, 18, 2, 5, 5, '#F97316');
    px(ctx, 19, 3, 3, 3, '#FEF08A');
    // Fuse & pin lever
    px(ctx, 12, 6, 8, 5, '#09090B');
    px(ctx, 13, 7, 6, 3, '#94A3B8');
    px(ctx, 9, 8, 4, 4, '#FACC15'); // safety ring
    // Ribbed olive/crimson frag shell
    px(ctx, 8, 11, 16, 17, '#09090B');
    px(ctx, 9, 12, 14, 15, '#15803D');
    px(ctx, 10, 13, 5, 13, '#22C55E');
    // Tactical segmentation grid + red hazard band
    px(ctx, 9, 16, 14, 2, '#DC2626');
    px(ctx, 9, 21, 14, 2, '#052E16');
    px(ctx, 15, 12, 2, 15, '#052E16');
  } else {
    // Sawed-off Outlaw Shotgun / Pistol
    // Wood stock
    px(ctx, 3, 18, 9, 8, '#09090B');
    px(ctx, 4, 19, 7, 6, '#92400E');
    px(ctx, 5, 20, 5, 2, '#D97706');
    // Receiver & Trigger guard
    px(ctx, 10, 14, 8, 7, '#09090B');
    px(ctx, 11, 15, 6, 5, '#475569');
    px(ctx, 12, 20, 4, 3, '#1E293B');
    // Twin Steel Barrels + Foregrip
    px(ctx, 17, 12, 13, 6, '#09090B');
    px(ctx, 18, 13, 11, 2, '#CBD5E1');
    px(ctx, 18, 15, 11, 2, '#64748B');
    px(ctx, 17, 17, 7, 3, '#78350F');
    // Brass sight glint
    px(ctx, 27, 11, 2, 2, '#FACC15');
  }
  return c;
}

function drawScenerySprite(id: ScenerySpriteId): HTMLCanvasElement {
  if (id === 'house_motel') {
    const [c, ctx] = makePixelCanvas(72, 60);
    // Ground shadow
    px(ctx, 4, 54, 64, 5, 'rgba(0,0,0,0.45)');
    // Neon rooftop sign frame ("MOTEL")
    px(ctx, 18, 2, 36, 12, '#09090B');
    px(ctx, 19, 3, 34, 10, '#1E1B4B');
    px(ctx, 20, 4, 32, 8, '#0EA5E9');
    px(ctx, 21, 5, 30, 6, '#1E1B4B');
    // Lit neon pixel letters M O T E L
    px(ctx, 23, 6, 4, 4, '#F472B6');
    px(ctx, 29, 6, 4, 4, '#38BDF8');
    px(ctx, 35, 6, 4, 4, '#F472B6');
    px(ctx, 41, 6, 4, 4, '#38BDF8');
    px(ctx, 47, 6, 3, 4, '#F472B6');
    // Sign poles
    px(ctx, 23, 14, 2, 6, '#64748B');
    px(ctx, 47, 14, 2, 6, '#64748B');
    // Flat motel roof overhang
    px(ctx, 4, 19, 64, 6, '#09090B');
    px(ctx, 5, 20, 62, 4, '#B91C1C');
    px(ctx, 5, 20, 62, 2, '#EF4444');
    // Stucco desert wall
    px(ctx, 7, 25, 58, 31, '#09090B');
    px(ctx, 8, 26, 56, 29, '#D6B898');
    px(ctx, 8, 49, 56, 6, '#A68364');
    // Glowing motel rooms (3 bays)
    for (let i = 0; i < 3; i++) {
      const bx = 11 + i * 18;
      // Door
      px(ctx, bx, 36, 7, 19, '#451A03');
      px(ctx, bx + 1, 37, 5, 17, '#78350F');
      px(ctx, bx + 5, 45, 1, 2, '#FACC15');
      // Warm lit window
      px(ctx, bx + 8, 36, 8, 10, '#1E293B');
      px(ctx, bx + 9, 37, 6, 8, i === 1 ? '#FDE047' : '#F59E0B');
      px(ctx, bx + 12, 37, 1, 8, '#78350F');
    }
    return c;
  }

  if (id === 'house_gas') {
    const [c, ctx] = makePixelCanvas(76, 60);
    px(ctx, 4, 54, 68, 5, 'rgba(0,0,0,0.45)');
    // Retro canopy roof
    px(ctx, 4, 14, 68, 10, '#09090B');
    px(ctx, 5, 15, 66, 8, '#F8FAFC');
    px(ctx, 5, 19, 66, 4, '#DC2626');
    // Canopy sign block
    px(ctx, 24, 6, 28, 9, '#09090B');
    px(ctx, 25, 7, 26, 7, '#FACC15');
    px(ctx, 28, 9, 20, 3, '#991B1B');
    // Support columns
    px(ctx, 10, 24, 5, 31, '#09090B');
    px(ctx, 11, 24, 3, 30, '#CBD5E1');
    px(ctx, 61, 24, 5, 31, '#09090B');
    px(ctx, 62, 24, 3, 30, '#CBD5E1');
    // Back garage station shop
    px(ctx, 20, 26, 36, 29, '#09090B');
    px(ctx, 21, 27, 34, 27, '#475569');
    px(ctx, 24, 31, 16, 14, '#FDE047'); // lit store window
    px(ctx, 26, 33, 12, 10, '#FEF08A');
    px(ctx, 43, 33, 10, 21, '#1E293B'); // garage door
    // Twin red fuel pumps in front
    px(ctx, 14, 40, 7, 15, '#DC2626');
    px(ctx, 15, 42, 5, 4, '#BAE6FD');
    px(ctx, 55, 40, 7, 15, '#DC2626');
    px(ctx, 56, 42, 5, 4, '#BAE6FD');
    return c;
  }

  if (id === 'house_ranch') {
    const [c, ctx] = makePixelCanvas(68, 58);
    px(ctx, 4, 52, 60, 5, 'rgba(0,0,0,0.45)');
    // Chimney
    px(ctx, 48, 8, 7, 14, '#7C2D12');
    px(ctx, 49, 9, 5, 12, '#B45309');
    // Pitched shingle roof (stepped pixels)
    for (let r = 0; r < 14; r++) {
      const rw = 16 + r * 3.8;
      const rx = 34 - rw / 2;
      px(ctx, rx, 10 + r, rw, 2, r % 2 === 0 ? '#7F1D1D' : '#991B1B');
    }
    px(ctx, 6, 23, 56, 3, '#450A0A');
    // Timber & adobe house body
    px(ctx, 10, 26, 48, 27, '#09090B');
    px(ctx, 11, 27, 46, 25, '#C28E66');
    px(ctx, 11, 47, 46, 5, '#8B5E3C');
    // Warm cozy glowing windows + front door
    px(ctx, 15, 32, 10, 10, '#451A03');
    px(ctx, 16, 33, 8, 8, '#FACC15');
    px(ctx, 20, 33, 1, 8, '#451A03');
    px(ctx, 16, 37, 8, 1, '#451A03');

    px(ctx, 43, 32, 10, 10, '#451A03');
    px(ctx, 44, 33, 8, 8, '#F59E0B');
    px(ctx, 48, 33, 1, 8, '#451A03');

    px(ctx, 29, 34, 10, 18, '#451A03');
    px(ctx, 30, 35, 8, 17, '#78350F');
    px(ctx, 36, 43, 1, 2, '#FACC15');
    return c;
  }

  if (id === 'tree_pine') {
    const [c, ctx] = makePixelCanvas(44, 60);
    px(ctx, 12, 54, 20, 4, 'rgba(0,0,0,0.42)');
    // Textured trunk
    px(ctx, 18, 42, 8, 14, '#3B1D0E');
    px(ctx, 20, 42, 4, 14, '#713F12');
    // 4 layered pine tiers with sunset rim highlights
    const tiers = [
      { y: 4, w: 12, h: 12 },
      { y: 12, w: 22, h: 13 },
      { y: 22, w: 30, h: 14 },
      { y: 32, w: 36, h: 13 },
    ];
    for (const t of tiers) {
      for (let r = 0; r < t.h; r++) {
        const w = Math.max(4, Math.round((t.w * (r + 2)) / t.h));
        const x = 22 - Math.floor(w / 2);
        px(ctx, x, t.y + r, w, 1, r < 3 ? '#15803D' : '#14532D');
        px(ctx, x + 1, t.y + r, Math.max(2, Math.floor(w * 0.35)), 1, '#22C55E');
        px(ctx, x + w - 2, t.y + r, 2, 1, '#052E16');
      }
    }
    return c;
  }

  if (id === 'tree_palm') {
    const [c, ctx] = makePixelCanvas(48, 64);
    px(ctx, 14, 58, 20, 4, 'rgba(0,0,0,0.4)');
    // Curved segmented trunk
    for (let i = 0; i < 36; i++) {
      const curve = Math.round(Math.sin(i * 0.08) * 5);
      px(ctx, 21 + curve, 24 + i, 6, 2, i % 4 < 2 ? '#78350F' : '#B45309');
      px(ctx, 21 + curve, 24 + i, 2, 2, '#D97706');
    }
    // Lush palm fronds radiating from crown (24, 22)
    const fronds = [
      [-18, 4], [-16, -6], [-8, -14], [8, -14], [16, -6], [18, 4],
    ];
    for (const [dx, dy] of fronds) {
      for (let s = 0; s <= 10; s++) {
        const fx = 24 + (dx * s) / 10;
        const fy = 22 + (dy * s) / 10 + (s * s) * 0.09;
        px(ctx, fx - 2, fy - 1, 5, 3, s < 6 ? '#16A34A' : '#15803D');
        px(ctx, fx - 1, fy - 1, 3, 1, '#4ADE80');
      }
    }
    // Coconuts
    px(ctx, 21, 23, 3, 3, '#451A03');
    px(ctx, 25, 24, 3, 3, '#451A03');
    return c;
  }

  if (id === 'tree_cactus') {
    const [c, ctx] = makePixelCanvas(36, 52);
    px(ctx, 10, 47, 16, 4, 'rgba(0,0,0,0.4)');
    // Main ribbed Saguaro trunk
    px(ctx, 13, 8, 10, 41, '#052E16');
    px(ctx, 14, 9, 8, 39, '#15803D');
    px(ctx, 15, 9, 3, 39, '#22C55E');
    px(ctx, 19, 9, 2, 39, '#166534');
    // Left arm
    px(ctx, 5, 18, 9, 6, '#052E16');
    px(ctx, 5, 13, 6, 11, '#052E16');
    px(ctx, 6, 14, 4, 9, '#15803D');
    px(ctx, 6, 19, 8, 4, '#22C55E');
    // Right arm
    px(ctx, 22, 23, 9, 6, '#052E16');
    px(ctx, 25, 16, 6, 13, '#052E16');
    px(ctx, 26, 17, 4, 11, '#15803D');
    px(ctx, 22, 24, 7, 4, '#22C55E');
    // Desert blossom at tip
    px(ctx, 16, 6, 4, 3, '#FACC15');
    return c;
  }

  if (id === 'prop_lamp') {
    const [c, ctx] = makePixelCanvas(32, 64);
    // Tall steel street lamp with glowing sodium light + halo
    px(ctx, 14, 10, 4, 52, '#334155');
    px(ctx, 15, 10, 2, 52, '#64748B');
    px(ctx, 12, 58, 8, 4, '#1E293B');
    // Overhanging arm
    px(ctx, 6, 8, 12, 3, '#475569');
    px(ctx, 4, 10, 8, 3, '#09090B');
    // Bright amber sodium lamp glow
    px(ctx, 5, 12, 6, 3, '#FEF08A');
    px(ctx, 3, 14, 10, 6, 'rgba(250, 204, 21, 0.35)');
    px(ctx, 1, 18, 14, 10, 'rgba(250, 204, 21, 0.14)');
    return c;
  }

  if (id === 'prop_billboard') {
    const [c, ctx] = makePixelCanvas(64, 56);
    // Support posts
    px(ctx, 12, 34, 4, 20, '#475569');
    px(ctx, 48, 34, 4, 20, '#475569');
    // Billboard board
    px(ctx, 4, 6, 56, 30, '#09090B');
    px(ctx, 6, 8, 52, 26, '#F59E0B');
    px(ctx, 8, 10, 48, 22, '#18181B');
    // Bold Route 66 / Nitro graphic blocks
    px(ctx, 11, 13, 14, 16, '#F8FAFC');
    px(ctx, 13, 15, 10, 12, '#DC2626');
    px(ctx, 29, 14, 23, 5, '#84CC16');
    px(ctx, 29, 22, 18, 4, '#FACC15');
    return c;
  }

  // prop_rock: desert red-rock mesa boulder
  const [c, ctx] = makePixelCanvas(44, 32);
  px(ctx, 4, 26, 36, 4, 'rgba(0,0,0,0.45)');
  px(ctx, 8, 10, 28, 18, '#451A03');
  px(ctx, 10, 8, 22, 18, '#9A3412');
  px(ctx, 12, 8, 14, 8, '#EA580C');
  px(ctx, 14, 9, 8, 4, '#FDBA74');
  px(ctx, 26, 15, 12, 12, '#7C2D12');
  return c;
}

function drawTrafficSprite(id: TrafficSpriteId): HTMLCanvasElement {
  if (id === 'truck_semi') {
    const [c, ctx] = makePixelCanvas(64, 68);
    px(ctx, 6, 61, 52, 5, 'rgba(0,0,0,0.5)');
    // Heavy rear dual tires
    px(ctx, 9, 51, 10, 13, '#09090B');
    px(ctx, 45, 51, 10, 13, '#09090B');
    // Towering corrugated metal trailer
    px(ctx, 6, 6, 52, 49, '#09090B');
    px(ctx, 8, 8, 48, 45, '#CBD5E1');
    px(ctx, 8, 8, 48, 6, '#F8FAFC');
    // Corrugated vertical door ribs
    for (let x = 12; x < 54; x += 6) {
      px(ctx, x, 14, 2, 34, '#94A3B8');
    }
    // Center split door latch
    px(ctx, 31, 14, 2, 35, '#475569');
    // Red/white hazard bumper + glowing brake lights
    px(ctx, 8, 48, 48, 5, '#1E293B');
    px(ctx, 10, 49, 8, 3, '#EF4444');
    px(ctx, 46, 49, 8, 3, '#EF4444');
    // Top amber clearance lights
    px(ctx, 12, 9, 3, 2, '#FACC15');
    px(ctx, 30, 9, 4, 2, '#FACC15');
    px(ctx, 49, 9, 3, 2, '#FACC15');
    return c;
  }

  const isPolice = id === 'car_police_a' || id === 'car_police_b';
  const [c, ctx] = makePixelCanvas(56, 44);
  px(ctx, 4, 38, 48, 4, 'rgba(0,0,0,0.48)');
  // Wide tires
  px(ctx, 6, 30, 9, 11, '#09090B');
  px(ctx, 41, 30, 9, 11, '#09090B');
  // Lower body
  px(ctx, 4, 18, 48, 17, '#09090B');
  px(ctx, 6, 19, 44, 14, isPolice ? '#1E293B' : '#B91C1C');
  px(ctx, 6, 19, 44, 4, isPolice ? '#F8FAFC' : '#EF4444');
  // Cabin & rear windshield
  px(ctx, 10, 8, 36, 12, '#09090B');
  px(ctx, 12, 9, 32, 10, isPolice ? '#F8FAFC' : '#DC2626');
  px(ctx, 14, 11, 28, 7, '#0F172A');
  px(ctx, 16, 12, 24, 2, '#38BDF8'); // sky glass reflection
  // Flashing Police Lightbar!
  if (isPolice) {
    const flashA = id === 'car_police_a';
    px(ctx, 19, 5, 18, 4, '#09090B');
    px(ctx, 20, 6, 7, 3, flashA ? '#EF4444' : '#7F1D1D');
    px(ctx, 29, 6, 7, 3, flashA ? '#1D4ED8' : '#38BDF8');
  }
  // Chrome bumper + bright glowing taillights + plate
  px(ctx, 7, 24, 11, 4, '#EF4444');
  px(ctx, 9, 25, 7, 2, '#FCA5A5');
  px(ctx, 38, 24, 11, 4, '#EF4444');
  px(ctx, 40, 25, 7, 2, '#FCA5A5');
  px(ctx, 23, 25, 10, 4, '#F8FAFC');
  px(ctx, 5, 30, 46, 3, '#94A3B8');
  return c;
}

function drawPickupSprite(id: PickupSpriteId): HTMLCanvasElement {
  const [c, ctx] = makePixelCanvas(32, 32);
  const border =
    id === 'pickup_nitro'
      ? '#84CC16'
      : id === 'pickup_gun'
        ? '#F97316'
        : id === 'pickup_grenade'
          ? '#EF4444'
          : '#FACC15';
  // Glowing crate halo
  px(ctx, 2, 2, 28, 28, '#09090B');
  px(ctx, 3, 3, 26, 26, border);
  px(ctx, 5, 5, 22, 22, '#18181B');
  if (id === 'pickup_bat') {
    ctx.drawImage(drawWeaponIcon('bat'), 2, 2, 28, 28);
  } else if (id === 'pickup_hockey') {
    ctx.drawImage(drawWeaponIcon('hockey'), 2, 2, 28, 28);
  } else if (id === 'pickup_gun') {
    ctx.drawImage(drawWeaponIcon('gun'), 2, 2, 28, 28);
  } else if (id === 'pickup_grenade') {
    ctx.drawImage(drawWeaponIcon('grenade'), 2, 2, 28, 28);
  } else {
    // Lightning / Nitro bottle
    px(ctx, 14, 7, 6, 5, '#84CC16');
    px(ctx, 11, 12, 9, 5, '#D9F99D');
    px(ctx, 14, 17, 6, 8, '#84CC16');
  }
  return c;
}

class PixelSpriteAtlas {
  private bikeCache = new Map<string, HTMLCanvasElement>();
  private sceneryCache = new Map<ScenerySpriteId, HTMLCanvasElement>();
  private trafficCache = new Map<TrafficSpriteId, HTMLCanvasElement>();
  private pickupCache = new Map<PickupSpriteId, HTMLCanvasElement>();
  private weaponIconDataUrls = new Map<WeaponKind, string>();

  public getBike(
    tier: BikeTierId,
    pose: BikePose,
    weapon: WeaponKind,
    isPlayer: boolean,
    hitFlash: boolean
  ): HTMLCanvasElement {
    const key = `${tier}:${pose}:${weapon}:${isPlayer ? 1 : 0}:${hitFlash ? 1 : 0}`;
    let sprite = this.bikeCache.get(key);
    if (!sprite) {
      sprite = drawBikeSprite(tier, pose, weapon, isPlayer, hitFlash);
      this.bikeCache.set(key, sprite);
    }
    return sprite;
  }

  public getScenery(id: ScenerySpriteId): HTMLCanvasElement {
    let sprite = this.sceneryCache.get(id);
    if (!sprite) {
      sprite = drawScenerySprite(id);
      this.sceneryCache.set(id, sprite);
    }
    return sprite;
  }

  public getTraffic(id: TrafficSpriteId): HTMLCanvasElement {
    let sprite = this.trafficCache.get(id);
    if (!sprite) {
      sprite = drawTrafficSprite(id);
      this.trafficCache.set(id, sprite);
    }
    return sprite;
  }

  public getPickup(id: PickupSpriteId): HTMLCanvasElement {
    let sprite = this.pickupCache.get(id);
    if (!sprite) {
      sprite = drawPickupSprite(id);
      this.pickupCache.set(id, sprite);
    }
    return sprite;
  }

  public getWeaponIconUrl(weapon: WeaponKind): string {
    if (typeof document === 'undefined') return '';
    let url = this.weaponIconDataUrls.get(weapon);
    if (!url) {
      url = drawWeaponIcon(weapon).toDataURL('image/png');
      this.weaponIconDataUrls.set(weapon, url);
    }
    return url;
  }
}

export const pixelAtlas = new PixelSpriteAtlas();
