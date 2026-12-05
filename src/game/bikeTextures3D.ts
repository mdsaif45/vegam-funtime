import * as THREE from 'three';

export interface PixelTexturePack {
  road: THREE.CanvasTexture;
  desert: THREE.CanvasTexture;
  motelWall: THREE.CanvasTexture;
  motelSign: THREE.CanvasTexture;
  gasShop: THREE.CanvasTexture;
  gasCanopy: THREE.CanvasTexture;
  ranchWall: THREE.CanvasTexture;
  billboard: THREE.CanvasTexture;
  truckDoors: THREE.CanvasTexture;
  pineBark: THREE.CanvasTexture;
  pineLeaves: THREE.CanvasTexture;
  boostPad: THREE.CanvasTexture;
  shadowDisc: THREE.CanvasTexture;
  pickupCrates: Record<'bat' | 'hockey' | 'gun' | 'grenade' | 'nitro', THREE.CanvasTexture>;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function toPixelTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  smooth = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  tex.minFilter = smooth ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter;
  tex.generateMipmaps = smooth;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function buildRoadTexture(): THREE.CanvasTexture {
  // 128x128 crisp pixel-art 4-lane desert highway tile with rumble curbs & double yellow centerline
  const [c, ctx] = makeCanvas(128, 128);

  // Gritty tarmac base
  ctx.fillStyle = '#1C1D24';
  ctx.fillRect(0, 0, 128, 128);

  // Deterministic pixel grain + tire wear tracks
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const h = ((x * 73 + y * 139) ^ (x * 19)) & 31;
      if (h < 4) {
        ctx.fillStyle = '#252630';
        ctx.fillRect(x, y, 2, 2);
      } else if (h === 15) {
        ctx.fillStyle = '#14151B';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // Subtle dark tire tracks in all 4 lanes
  ctx.fillStyle = 'rgba(10, 10, 14, 0.32)';
  for (const lx of [22, 46, 82, 106]) {
    ctx.fillRect(lx - 4, 0, 8, 128);
  }

  // Side desert shoulder strips + red/orange-white rumble curbs
  for (let y = 0; y < 128; y += 16) {
    const isOrange = (y / 16) % 2 === 0;
    ctx.fillStyle = isOrange ? '#EA580C' : '#F8FAFC';
    ctx.fillRect(0, y, 6, 16);
    ctx.fillRect(122, y, 6, 16);
    ctx.fillStyle = '#0F1117';
    ctx.fillRect(6, y, 2, 16);
    ctx.fillRect(120, y, 2, 16);
  }

  // Crisp double-yellow center divider
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(61, 0, 2, 128);
  ctx.fillRect(65, 0, 2, 128);

  // Dashed crisp white lane markers (left & right lanes)
  ctx.fillStyle = '#E2E8F0';
  for (let y = 8; y < 128; y += 32) {
    ctx.fillRect(34, y, 2, 16);
    ctx.fillRect(92, y, 2, 16);
  }

  const tex = toPixelTexture(c, 1, 24);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function buildDesertTexture(): THREE.CanvasTexture {
  // 64x64 rich sunset terracotta canyon floor with pixel pebbles & layered sand bands
  const [c, ctx] = makeCanvas(64, 64);
  ctx.fillStyle = '#4B2418';
  ctx.fillRect(0, 0, 64, 64);

  // Subtle horizontal desert strata bands
  for (let y = 0; y < 64; y += 4) {
    ctx.fillStyle = (y / 4) % 2 === 0 ? '#57291A' : '#431F15';
    ctx.fillRect(0, y, 64, 4);
  }

  // Pixel grit, warm dust specks & scrub pebbles
  for (let y = 0; y < 64; y += 2) {
    for (let x = 0; x < 64; x += 2) {
      const n = ((x * 41 + y * 97) ^ (y * 13)) & 31;
      if (n === 1 || n === 2) {
        ctx.fillStyle = '#7C361E';
        ctx.fillRect(x, y, 2, 2);
      } else if (n === 9) {
        ctx.fillStyle = '#2F1510';
        ctx.fillRect(x, y, 2, 2);
      } else if (n === 22) {
        ctx.fillStyle = '#9A4322';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  return toPixelTexture(c, 18, 28);
}

function buildMotelWallTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 32);
  ctx.fillStyle = '#D9BC9B';
  ctx.fillRect(0, 0, 64, 32);
  ctx.fillStyle = '#A88260';
  ctx.fillRect(0, 25, 64, 7);

  // 3 glowing motel bays (door + warm lit window)
  for (let i = 0; i < 3; i++) {
    const bx = 4 + i * 20;
    ctx.fillStyle = '#451A03';
    ctx.fillRect(bx, 10, 7, 22);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(bx + 1, 11, 5, 20);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(bx + 5, 20, 1, 2);

    ctx.fillStyle = '#1E293B';
    ctx.fillRect(bx + 9, 10, 8, 10);
    ctx.fillStyle = i === 1 ? '#FEF08A' : '#F59E0B';
    ctx.fillRect(bx + 10, 11, 6, 8);
    ctx.fillStyle = '#451A03';
    ctx.fillRect(bx + 13, 11, 1, 8);
  }
  return toPixelTexture(c);
}

function buildMotelSignTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 20);
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, 64, 20);
  ctx.fillStyle = '#0EA5E9';
  ctx.fillRect(2, 2, 60, 16);
  ctx.fillStyle = '#1E1B4B';
  ctx.fillRect(4, 4, 56, 12);

  // Crisp pixel neon blocks for MOTEL
  ctx.fillStyle = '#F472B6';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MOTEL', 32, 11);
  return toPixelTexture(c);
}

function buildGasShopTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 32);
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 64, 32);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 24, 64, 8);
  // Warm lit convenience store window
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(5, 6, 26, 16);
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(7, 8, 22, 12);
  ctx.fillStyle = '#FEF9C3';
  ctx.fillRect(9, 10, 10, 6);
  // Garage bay roll-up door
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(36, 7, 22, 25);
  ctx.fillStyle = '#334155';
  for (let y = 10; y < 30; y += 4) {
    ctx.fillRect(38, y, 18, 2);
  }
  return toPixelTexture(c);
}

function buildGasCanopyTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 16);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 64, 10);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(0, 10, 64, 6);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(0, 8, 64, 2);
  return toPixelTexture(c);
}

function buildRanchWallTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 32);
  ctx.fillStyle = '#C69065';
  ctx.fillRect(0, 0, 64, 32);
  ctx.fillStyle = '#8B5A38';
  ctx.fillRect(0, 26, 64, 6);

  // Two cozy glowing ranch windows + center wood door
  for (const wx of [6, 46]) {
    ctx.fillStyle = '#451A03';
    ctx.fillRect(wx, 8, 12, 11);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(wx + 1, 9, 10, 9);
    ctx.fillStyle = '#451A03';
    ctx.fillRect(wx + 6, 9, 1, 9);
    ctx.fillRect(wx + 1, 13, 10, 1);
  }
  ctx.fillStyle = '#451A03';
  ctx.fillRect(26, 10, 12, 22);
  ctx.fillStyle = '#78350F';
  ctx.fillRect(28, 12, 8, 20);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(34, 21, 1, 2);
  return toPixelTexture(c);
}

function buildBillboardTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 32);
  ctx.fillStyle = '#18181B';
  ctx.fillRect(0, 0, 64, 32);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(2, 2, 60, 28);
  ctx.fillStyle = '#111827';
  ctx.fillRect(4, 4, 56, 24);
  // Route 66 Shield + NITRO promo
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(7, 7, 18, 18);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(9, 9, 14, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('66', 16, 19);

  ctx.fillStyle = '#84CC16';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('NITRO', 28, 15);
  ctx.fillStyle = '#FACC15';
  ctx.fillText('JACK!', 28, 24);
  return toPixelTexture(c);
}

function buildTruckDoorsTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(32, 32);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 32, 5);
  for (let x = 3; x < 30; x += 4) {
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(x, 5, 1, 22);
  }
  ctx.fillStyle = '#475569';
  ctx.fillRect(15, 5, 2, 23);
  // Hazard stripe bar
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 27, 32, 5);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(2, 28, 6, 3);
  ctx.fillRect(24, 28, 6, 3);
  return toPixelTexture(c);
}

function buildPineBarkTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(16, 16);
  ctx.fillStyle = '#5B2C16';
  ctx.fillRect(0, 0, 16, 16);
  for (let y = 0; y < 16; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? '#3E1D0E' : '#783B1D';
    ctx.fillRect((y * 3) % 12, y, 4, 2);
  }
  return toPixelTexture(c, 1, 2);
}

function buildPineLeavesTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(16, 16);
  ctx.fillStyle = '#14532D';
  ctx.fillRect(0, 0, 16, 16);
  for (let y = 0; y < 16; y += 2) {
    for (let x = 0; x < 16; x += 2) {
      const k = (x * 7 + y * 13) % 5;
      if (k === 0) {
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(x, y, 2, 2);
      } else if (k === 1) {
        ctx.fillStyle = '#15803D';
        ctx.fillRect(x, y, 2, 2);
      } else if (k === 4) {
        ctx.fillStyle = '#052E16';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  return toPixelTexture(c, 2, 2);
}

function buildBoostPadTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(32, 64);
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, 32, 64);
  ctx.fillStyle = '#365314';
  ctx.fillRect(2, 2, 28, 60);
  // 3 Glowing Lime Chevrons pointing down the highway
  for (const cy of [14, 34, 54]) {
    ctx.fillStyle = '#84CC16';
    ctx.beginPath();
    ctx.moveTo(16, cy - 10);
    ctx.lineTo(28, cy);
    ctx.lineTo(22, cy);
    ctx.lineTo(16, cy - 5);
    ctx.lineTo(10, cy);
    ctx.lineTo(4, cy);
    ctx.closePath();
    ctx.fill();
  }
  return toPixelTexture(c);
}

function buildShadowDiscTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return toPixelTexture(c, 1, 1, true);
}

function buildPickupCrateTexture(
  kind: 'bat' | 'hockey' | 'gun' | 'grenade' | 'nitro'
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(32, 32);
  const border =
    kind === 'nitro'
      ? '#84CC16'
      : kind === 'gun'
        ? '#F97316'
        : kind === 'grenade'
          ? '#EF4444'
          : kind === 'hockey'
            ? '#38BDF8'
            : '#FACC15';
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = border;
  ctx.fillRect(2, 2, 28, 28);
  ctx.fillStyle = '#18181B';
  ctx.fillRect(5, 5, 22, 22);

  ctx.fillStyle = border;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const glyph =
    kind === 'nitro'
      ? 'N2O'
      : kind === 'gun'
        ? 'GUN'
        : kind === 'grenade'
          ? 'TNT'
          : kind === 'hockey'
            ? 'STK'
            : 'BAT';
  ctx.fillText(glyph, 16, 17);
  return toPixelTexture(c);
}

export function createPixelTexturePack(): PixelTexturePack {
  const road = buildRoadTexture();
  const desert = buildDesertTexture();
  const motelWall = buildMotelWallTexture();
  const motelSign = buildMotelSignTexture();
  const gasShop = buildGasShopTexture();
  const gasCanopy = buildGasCanopyTexture();
  const ranchWall = buildRanchWallTexture();
  const billboard = buildBillboardTexture();
  const truckDoors = buildTruckDoorsTexture();
  const pineBark = buildPineBarkTexture();
  const pineLeaves = buildPineLeavesTexture();
  const boostPad = buildBoostPadTexture();
  const shadowDisc = buildShadowDiscTexture();

  const pickupCrates = {
    bat: buildPickupCrateTexture('bat'),
    hockey: buildPickupCrateTexture('hockey'),
    gun: buildPickupCrateTexture('gun'),
    grenade: buildPickupCrateTexture('grenade'),
    nitro: buildPickupCrateTexture('nitro'),
  };

  const all: THREE.Texture[] = [
    road,
    desert,
    motelWall,
    motelSign,
    gasShop,
    gasCanopy,
    ranchWall,
    billboard,
    truckDoors,
    pineBark,
    pineLeaves,
    boostPad,
    shadowDisc,
    ...Object.values(pickupCrates),
  ];

  return {
    road,
    desert,
    motelWall,
    motelSign,
    gasShop,
    gasCanopy,
    ranchWall,
    billboard,
    truckDoors,
    pineBark,
    pineLeaves,
    boostPad,
    shadowDisc,
    pickupCrates,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
