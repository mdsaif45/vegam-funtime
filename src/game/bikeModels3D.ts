import * as THREE from 'three';
import {
  BIKE_TIERS,
  type BikeTierId,
  type BikeWeaponId,
  type RoadsidePropKind,
} from './bikeEngine';
import type { PixelTexturePack } from './bikeTextures3D';

export interface MotorcycleRig3D {
  tier: BikeTierId;
  group: THREE.Group;
  bodyPivot: THREE.Group;
  wheels: THREE.Object3D[];
  armRightPivot: THREE.Group;
  armLeftPivot: THREE.Group;
  rightWeapons: Record<BikeWeaponId, THREE.Object3D>;
  leftWeapons: Record<BikeWeaponId, THREE.Object3D>;
  muzzleFlash: THREE.Object3D;
  nitroFlames: THREE.Object3D[];
  bodyMaterials: THREE.MeshStandardMaterial[];
  baseColors: THREE.Color[];
}

export interface TrafficRig3D {
  kind: 'sedan' | 'police' | 'truck' | 'boost';
  group: THREE.Group;
  wheels: THREE.Object3D[];
  policeRedMat?: THREE.MeshStandardMaterial;
  policeBlueMat?: THREE.MeshStandardMaterial;
}

function addContactShadow(
  parent: THREE.Object3D,
  tex: THREE.Texture,
  width: number,
  length: number
): void {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.82,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, length), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  parent.add(mesh);
}

function buildWeaponMesh(kind: BikeWeaponId, sideSign: 1 | -1): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'bat') {
    // Composite 3D Slugger Baseball Bat (grip + tapered hardwood barrel + tip cap)
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.04, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: '#18181B', roughness: 0.85 })
    );
    grip.position.y = 0.18;
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.042, 0.82, 8),
      new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.55, metalness: 0.05 })
    );
    barrel.position.y = 0.72;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.078, 0.078, 0.1, 8),
      new THREE.MeshStandardMaterial({ color: '#FEF08A', roughness: 0.45 })
    );
    band.position.y = 1.02;
    g.add(grip, barrel, band);
    g.rotation.z = -sideSign * 0.85;
  } else if (kind === 'hockey') {
    // Long-reach 3D Hockey Stick with striped shaft & curved white-taped blade!
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 1.45, 0.055),
      new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.45, metalness: 0.15 })
    );
    shaft.position.y = 0.72;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.062, 0.24, 0.062),
      new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.5 })
    );
    stripe.position.y = 0.95;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.12, 0.06),
      new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.7 })
    );
    blade.position.set(sideSign * 0.22, 1.42, 0.05);
    blade.rotation.z = sideSign * 0.22;
    const tape = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.13, 0.066),
      new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.85 })
    );
    tape.position.set(sideSign * 0.34, 1.44, 0.05);
    g.add(shaft, stripe, blade, tape);
    g.rotation.z = -sideSign * 0.95;
  } else if (kind === 'gun') {
    // 3D Sawed-Off Double-Barrel Outlaw Shotgun pointing forward (-Z)
    const stock = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.14, 0.34),
      new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.7 })
    );
    stock.position.set(0, 0.02, 0.12);
    const receiver = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.13, 0.32),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.8 })
    );
    receiver.position.set(0, 0.08, -0.16);
    const barrelMat = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      roughness: 0.25,
      metalness: 0.9,
    });
    const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.72, 8), barrelMat);
    barrelL.rotation.x = Math.PI / 2;
    barrelL.position.set(-0.034, 0.1, -0.58);
    const barrelR = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.72, 8), barrelMat);
    barrelR.rotation.x = Math.PI / 2;
    barrelR.position.set(0.034, 0.1, -0.58);
    g.add(stock, receiver, barrelL, barrelR);
  } else {
    // 3D Molotov / Tactical Frag Grenade with lit emissive spark
    const body = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.12, 0),
      new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.6, metalness: 0.2 })
    );
    body.position.y = 0.14;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 0.05, 8),
      new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.5 })
    );
    band.position.y = 0.14;
    const spark = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 6, 6),
      new THREE.MeshBasicMaterial({ color: '#FACC15' })
    );
    spark.position.set(0.04, 0.28, 0);
    g.add(body, band, spark);
  }

  return g;
}

function makeWheel(
  radius: number,
  width: number,
  rimColor: string,
  knobby = false
): THREE.Group {
  const w = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({
    color: '#111318',
    roughness: knobby ? 0.95 : 0.82,
    metalness: 0.05,
  });
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, knobby ? 10 : 14),
    tireMat
  );
  tire.rotation.z = Math.PI / 2;
  w.add(tire);

  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    roughness: 0.28,
    metalness: 0.85,
  });
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.03, 8),
    rimMat
  );
  rim.rotation.z = Math.PI / 2;
  w.add(rim);

  // Subtle spoke crossbar so wheel spin is visibly legible
  const spoke = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.04, radius * 1.04, 0.06),
    rimMat
  );
  w.add(spoke);
  return w;
}

export function buildMotorcycle3D(
  tier: BikeTierId,
  isPlayer: boolean,
  textures: PixelTexturePack
): MotorcycleRig3D {
  const spec = BIKE_TIERS[tier];
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  addContactShadow(group, textures.shadowDisc, 1.75, 3.2);

  // Shared PBR Materials with crisp metallic / leather / chrome contrast
  const primaryMat = new THREE.MeshStandardMaterial({
    color: spec.color,
    roughness: tier === 'baja-scrambler' ? 0.52 : 0.28,
    metalness: tier === 'apex-phantom' || tier === 'viper-gt' ? 0.62 : 0.45,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: spec.secondaryColor,
    roughness: 0.5,
    metalness: 0.35,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: spec.accent,
    roughness: 0.3,
    metalness: 0.55,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#E2E8F0',
    roughness: 0.16,
    metalness: 0.94,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#27272A',
    roughness: 0.48,
    metalness: 0.72,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: '#EF4444',
    emissive: '#EF4444',
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const headLightMat = new THREE.MeshStandardMaterial({
    color: '#FEF9C3',
    emissive: '#FDE047',
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });

  const bodyMaterials: THREE.MeshStandardMaterial[] = [primaryMat, accentMat];
  const baseColors: THREE.Color[] = [primaryMat.color.clone(), accentMat.color.clone()];

  // Class-specific wheel geometry & wheelbase
  const isChopper = tier === 'iron-chopper';
  const isDirt = tier === 'baja-scrambler';
  const isSport = tier === 'viper-gt';
  const isTurbine = tier === 'apex-phantom';
  const isBullet = tier === 'royal-bullet';

  const rearRadius = isDirt ? 0.48 : 0.43;
  const rearWidth = isChopper ? 0.42 : isSport || isTurbine ? 0.38 : isDirt ? 0.26 : 0.3;
  const frontRadius = isDirt ? 0.5 : isChopper ? 0.46 : 0.41;
  const frontWidth = isDirt ? 0.22 : 0.26;
  const frontZ = isChopper ? -1.32 : isTurbine ? -1.16 : -1.04;
  const rearZ = isTurbine ? 1.06 : 0.98;

  const rimHex = isBullet ? '#F59E0B' : isTurbine ? '#FACC15' : '#CBD5E1';
  const rearWheel = makeWheel(rearRadius, rearWidth, rimHex, isDirt);
  rearWheel.position.set(0, rearRadius, rearZ);
  const frontWheel = makeWheel(frontRadius, frontWidth, rimHex, isDirt);
  frontWheel.position.set(0, frontRadius, frontZ);
  bodyPivot.add(rearWheel, frontWheel);

  // Engine Block & Frame Cradle
  const engineBlock = new THREE.Mesh(
    new THREE.BoxGeometry(isChopper ? 0.58 : 0.48, 0.46, 0.85),
    darkMetalMat
  );
  engineBlock.position.set(0, 0.62, 0.02);
  bodyPivot.add(engineBlock);

  // Cylinder cooling fins / V-Twin chrome detail
  const finLeft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.42), chromeMat);
  finLeft.position.set(-0.3, 0.64, -0.05);
  const finRight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.42), chromeMat);
  finRight.position.set(0.3, 0.64, -0.05);
  bodyPivot.add(finLeft, finRight);

  // Front Forks (Distinct rake angles per class!)
  const forkRake = isChopper ? 0.58 : isDirt ? 0.24 : 0.32;
  const forkLen = isChopper ? 1.28 : isDirt ? 1.1 : 0.95;
  const forkGeo = new THREE.CylinderGeometry(0.042, 0.038, forkLen, 8);
  const forkL = new THREE.Mesh(forkGeo, isSport || isTurbine ? accentMat : chromeMat);
  forkL.position.set(-0.22, 0.86, frontZ + 0.22);
  forkL.rotation.x = forkRake;
  const forkR = new THREE.Mesh(forkGeo, isSport || isTurbine ? accentMat : chromeMat);
  forkR.position.set(0.22, 0.86, frontZ + 0.22);
  forkR.rotation.x = forkRake;
  bodyPivot.add(forkL, forkR);

  // Class-distinct Bodywork, Tank, Fairing, Exhausts & Handlebars!
  const nitroFlames: THREE.Object3D[] = [];
  const flameMat = new THREE.MeshBasicMaterial({
    color: isTurbine ? '#22D3EE' : '#84CC16',
    transparent: true,
    opacity: 0.92,
  });
  const flameCoreMat = new THREE.MeshBasicMaterial({ color: '#FEF9C3' });

  const addExhaustFlame = (x: number, y: number, z: number, scale = 1) => {
    const fg = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.13 * scale, 0.95 * scale, 7), flameMat);
    outer.rotation.x = Math.PI / 2;
    outer.position.z = 0.46 * scale;
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.06 * scale, 0.58 * scale, 6), flameCoreMat);
    core.rotation.x = Math.PI / 2;
    core.position.z = 0.28 * scale;
    fg.add(outer, core);
    fg.position.set(x, y, z);
    fg.visible = false;
    bodyPivot.add(fg);
    nitroFlames.push(fg);
  };

  let barY = 1.24;
  let barZ = -0.58;
  let barWidth = 0.96;
  let riderLeanX = 0.14;
  let seatY = 0.94;

  if (isBullet) {
    // ROYAL BULLET 350: Classic teardrop tank, round chrome headlamp, flat fender, long peashooter muffler
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.82), primaryMat);
    tank.position.set(0, 1.05, -0.26);
    const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.72), accentMat);
    goldStripe.position.set(0, 1.08, -0.26);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.88), secondaryMat);
    seat.position.set(0, 0.93, 0.44);
    const rearFender = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.72), primaryMat);
    rearFender.position.set(0, 0.84, 1.06);
    rearFender.rotation.x = -0.28;
    const headLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.24, 10), chromeMat);
    headLamp.rotation.x = Math.PI / 2;
    headLamp.position.set(0, 1.18, frontZ + 0.1);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.14, 10), headLightMat);
    lens.position.set(0, 1.18, frontZ - 0.03);
    lens.rotation.y = Math.PI;
    // Signature straight chrome Bullet muffler on right side
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 1.38, 8), chromeMat);
    muffler.rotation.x = Math.PI / 2;
    muffler.position.set(0.33, 0.44, 0.62);
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.12), tailLightMat);
    tailLight.position.set(0, 0.86, 1.38);
    bodyPivot.add(tank, goldStripe, seat, rearFender, headLamp, lens, muffler, tailLight);
    addExhaustFlame(0.33, 0.44, 1.34, 0.9);
  } else if (isDirt) {
    // BAJA SCRAMBLER 450: High motocross fenders, tall seat, upswept scrambler exhaust, bright yellow handguards
    seatY = 1.06;
    barY = 1.38;
    barWidth = 1.06;
    riderLeanX = 0.2;
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.76), primaryMat);
    tank.position.set(0, 1.14, -0.3);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.96), secondaryMat);
    seat.position.set(0, 1.05, 0.36);
    const highFrontFender = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.68), primaryMat);
    highFrontFender.position.set(0, 1.12, frontZ - 0.08);
    highFrontFender.rotation.x = 0.16;
    const highRearFender = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.76), primaryMat);
    highRearFender.position.set(0, 1.08, 1.14);
    highRearFender.rotation.x = 0.26;
    const numberPlate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.08), accentMat);
    numberPlate.position.set(0, 1.32, frontZ + 0.18);
    // High upswept scrambler exhaust
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.98, 8), darkMetalMat);
    muffler.rotation.x = Math.PI / 2 - 0.22;
    muffler.position.set(0.28, 0.88, 0.82);
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.08), tailLightMat);
    tailLight.position.set(0, 1.12, 1.5);
    bodyPivot.add(tank, seat, highFrontFender, highRearFender, numberPlate, muffler, tailLight);
    addExhaustFlame(0.28, 0.98, 1.32, 0.95);
  } else if (isChopper) {
    // IRON CHOPPER 900: Long raked forks, ape-hangers, crimson cruiser tank, fat rear fender, twin chrome pipes!
    seatY = 0.84;
    barY = 1.46;
    barZ = -0.42;
    barWidth = 1.18;
    riderLeanX = -0.06; // Laid-back outlaw cruiser posture!
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.92), primaryMat);
    tank.position.set(0, 1.04, -0.34);
    tank.rotation.x = 0.18;
    const flameDecal = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.65), accentMat);
    flameDecal.position.set(0, 1.06, -0.36);
    flameDecal.rotation.x = 0.18;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.78), secondaryMat);
    seat.position.set(0, 0.82, 0.34);
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.12), secondaryMat);
    backrest.position.set(0, 1.08, 0.86);
    const fatFender = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.88), primaryMat);
    fatFender.position.set(0, 0.78, 1.08);
    // Twin angled V-twin chrome pipes
    for (const sx of [-0.36, 0.36]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.38, 8), chromeMat);
      pipe.rotation.x = Math.PI / 2 - 0.1;
      pipe.position.set(sx, 0.44, 0.66);
      bodyPivot.add(pipe);
      addExhaustFlame(sx, 0.5, 1.38, 1.0);
    }
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.1), tailLightMat);
    tailLight.position.set(0, 0.82, 1.5);
    bodyPivot.add(tank, flameDecal, seat, backrest, fatFender, tailLight);
  } else if (isSport) {
    // VIPER ZX-1000: Full sculpted Acid-Lime aero fairing, smoked windscreen, swept racing tail, tucked rider!
    seatY = 0.96;
    barY = 1.12;
    barZ = -0.62;
    barWidth = 0.84;
    riderLeanX = 0.46; // Aggressive sportbike crouch!
    const sideFairing = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 1.32), primaryMat);
    sideFairing.position.set(0, 0.82, -0.26);
    const lowerBelly = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.24, 1.18), secondaryMat);
    lowerBelly.position.set(0, 0.44, -0.15);
    const noseCone = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.64), primaryMat);
    noseCone.position.set(0, 1.02, -0.96);
    noseCone.rotation.x = 0.38;
    const windScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.36, 0.44),
      new THREE.MeshStandardMaterial({
        color: '#090D16',
        roughness: 0.1,
        metalness: 0.8,
        transparent: true,
        opacity: 0.85,
      })
    );
    windScreen.position.set(0, 1.3, -0.82);
    windScreen.rotation.x = 0.62;
    const tailCowl = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.96), primaryMat);
    tailCowl.position.set(0, 1.06, 0.94);
    tailCowl.rotation.x = 0.24;
    const racingStripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 1.8), accentMat);
    racingStripe.position.set(0, 1.08, 0.14);
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.08), tailLightMat);
    tailLight.position.set(0, 1.16, 1.42);
    // Twin under-tail titanium canisters
    for (const sx of [-0.28, 0.28]) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.72, 8), darkMetalMat);
      can.rotation.x = Math.PI / 2 - 0.2;
      can.position.set(sx, 0.86, 1.06);
      bodyPivot.add(can);
      addExhaustFlame(sx, 0.94, 1.44, 1.15);
    }
    bodyPivot.add(sideFairing, lowerBelly, noseCone, windScreen, tailCowl, racingStripe, tailLight);
  } else {
    // APEX TURBINE Y2K (Tier 5 Boss Jet Superbike!): Electric Cobalt & Gold aero chassis + glowing Cyan Jet Turbine!
    seatY = 0.92;
    barY = 1.08;
    barZ = -0.66;
    barWidth = 0.82;
    riderLeanX = 0.54;
    const aeroBody = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.58, 1.66), primaryMat);
    aeroBody.position.set(0, 0.82, -0.14);
    const intakeL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 1.05), secondaryMat);
    intakeL.position.set(-0.48, 0.84, -0.2);
    const intakeR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 1.05), secondaryMat);
    intakeR.position.set(0.48, 0.84, -0.2);
    const goldWingL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.66), accentMat);
    goldWingL.position.set(-0.56, 0.96, 0.28);
    goldWingL.rotation.z = 0.22;
    const goldWingR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.66), accentMat);
    goldWingR.position.set(0.56, 0.96, 0.28);
    goldWingR.rotation.z = -0.22;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.34, 0.64),
      new THREE.MeshStandardMaterial({ color: '#020617', roughness: 0.08, metalness: 0.9 })
    );
    canopy.position.set(0, 1.24, -0.84);
    canopy.rotation.x = 0.68;

    // Signature Center MTT Y2K Jet Turbine Tailcone with Glowing Cyan Afterburner Ring!
    const turbineHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 0.72, 12),
      chromeMat
    );
    turbineHousing.rotation.x = Math.PI / 2;
    turbineHousing.position.set(0, 0.96, 1.18);
    const turbineGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.14, 12),
      new THREE.MeshStandardMaterial({
        color: '#22D3EE',
        emissive: '#06B6D4',
        emissiveIntensity: 2.4,
        roughness: 0.1,
      })
    );
    turbineGlow.rotation.x = Math.PI / 2;
    turbineGlow.position.set(0, 0.96, 1.5);
    const tailStrip = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.08), tailLightMat);
    tailStrip.position.set(0, 1.18, 1.38);

    bodyPivot.add(
      aeroBody,
      intakeL,
      intakeR,
      goldWingL,
      goldWingR,
      canopy,
      turbineHousing,
      turbineGlow,
      tailStrip
    );
    addExhaustFlame(0, 0.96, 1.56, 1.55);
  }

  // Handlebars + Grips
  const handleBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, barWidth, 8),
    chromeMat
  );
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, barY, barZ);
  bodyPivot.add(handleBar);

  for (const gx of [-barWidth * 0.46, barWidth * 0.46]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.18, 8), darkMetalMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, barY, barZ);
    bodyPivot.add(grip);
  }

  // Rider Body (Legs, Torso, Jacket Chevron, Helmet, Visor, Articulated Weapon Arms!)
  const jacketMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#18181B' : '#27272A',
    roughness: 0.72,
    metalness: 0.12,
  });
  const helmetMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#84CC16' : spec.color,
    roughness: 0.22,
    metalness: 0.45,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: '#090D16',
    roughness: 0.1,
    metalness: 0.9,
  });
  const jeansMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.88 });

  bodyMaterials.push(helmetMat);
  baseColors.push(helmetMat.color.clone());

  // Rider Legs gripping tank
  for (const lx of [-0.3, 0.3]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.24), jeansMat);
    leg.position.set(lx, seatY - 0.18, 0.18);
    leg.rotation.x = -0.35;
    bodyPivot.add(leg);
  }

  // Torso Group (angled forward for superbikes, upright for Bullet/Chopper!)
  const riderTorsoGroup = new THREE.Group();
  riderTorsoGroup.position.set(0, seatY + 0.08, 0.34);
  riderTorsoGroup.rotation.x = -riderLeanX;
  bodyPivot.add(riderTorsoGroup);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.34), jacketMat);
  torso.position.set(0, 0.36, 0);
  const backStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.42, 0.04),
    isPlayer
      ? new THREE.MeshStandardMaterial({ color: '#84CC16', emissive: '#4D7C0F', emissiveIntensity: 0.4 })
      : accentMat
  );
  backStripe.position.set(0, 0.38, 0.18);
  riderTorsoGroup.add(torso, backStripe);

  // Full-Face Racing / Biker Helmet + Visor
  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.42), helmetMat);
  helmet.position.set(0, 0.9, -0.02);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.32), visorMat);
  visor.position.set(0, 0.91, -0.08);
  riderTorsoGroup.add(helmet, visor);

  // Articulated Left & Right Rider Arms + 3D Held Weapons!
  const armRightPivot = new THREE.Group();
  armRightPivot.position.set(0.38, 0.62, 0);
  riderTorsoGroup.add(armRightPivot);

  const armLeftPivot = new THREE.Group();
  armLeftPivot.position.set(-0.38, 0.62, 0);
  riderTorsoGroup.add(armLeftPivot);

  const armMeshGeo = new THREE.BoxGeometry(0.16, 0.16, 0.62);
  const armR = new THREE.Mesh(armMeshGeo, jacketMat);
  armR.position.set(0.06, -0.04, -0.28);
  armRightPivot.add(armR);

  const armL = new THREE.Mesh(armMeshGeo, jacketMat);
  armL.position.set(-0.06, -0.04, -0.28);
  armLeftPivot.add(armL);

  const rightWeapons: Record<BikeWeaponId, THREE.Object3D> = {
    bat: buildWeaponMesh('bat', 1),
    hockey: buildWeaponMesh('hockey', 1),
    gun: buildWeaponMesh('gun', 1),
    grenade: buildWeaponMesh('grenade', 1),
  };
  const leftWeapons: Record<BikeWeaponId, THREE.Object3D> = {
    bat: buildWeaponMesh('bat', -1),
    hockey: buildWeaponMesh('hockey', -1),
    gun: buildWeaponMesh('gun', -1),
    grenade: buildWeaponMesh('grenade', -1),
  };

  for (const wKey of ['bat', 'hockey', 'gun', 'grenade'] as BikeWeaponId[]) {
    rightWeapons[wKey].position.set(0.12, -0.02, -0.56);
    rightWeapons[wKey].visible = false;
    armRightPivot.add(rightWeapons[wKey]);

    leftWeapons[wKey].position.set(-0.12, -0.02, -0.56);
    leftWeapons[wKey].visible = false;
    armLeftPivot.add(leftWeapons[wKey]);
  }

  // Bright 3D Shotgun Muzzle Flash starburst
  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshBasicMaterial({ color: '#FEF08A' })
  );
  muzzleFlash.position.set(0.12, 0.08, -1.5);
  muzzleFlash.visible = false;
  armRightPivot.add(muzzleFlash);

  return {
    tier,
    group,
    bodyPivot,
    wheels: [frontWheel, rearWheel],
    armRightPivot,
    armLeftPivot,
    rightWeapons,
    leftWeapons,
    muzzleFlash,
    nitroFlames,
    bodyMaterials,
    baseColors,
  };
}

export function buildTrafficVehicle3D(
  kind: 'sedan' | 'police' | 'truck' | 'boost',
  colorHex: string,
  textures: PixelTexturePack
): TrafficRig3D {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  if (kind === 'boost') {
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 6.2),
      new THREE.MeshBasicMaterial({
        map: textures.boostPad,
        transparent: false,
      })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.04;
    group.add(pad);
    return { kind, group, wheels };
  }

  const tailMat = new THREE.MeshStandardMaterial({
    color: '#EF4444',
    emissive: '#EF4444',
    emissiveIntensity: 1.7,
    roughness: 0.2,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0F172A',
    roughness: 0.14,
    metalness: 0.85,
  });
  const bumperMat = new THREE.MeshStandardMaterial({
    color: '#CBD5E1',
    roughness: 0.24,
    metalness: 0.85,
  });

  if (kind === 'truck') {
    addContactShadow(group, textures.shadowDisc, 3.6, 11.2);
    // 18-Wheeler Tractor Cab + Towering Corrugated Pixel-Textured Trailer!
    const cabMat = new THREE.MeshStandardMaterial({ color: '#B91C1C', roughness: 0.35, metalness: 0.45 });
    const trailerSideMat = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      roughness: 0.42,
      metalness: 0.38,
    });
    const trailerRearMat = new THREE.MeshStandardMaterial({
      map: textures.truckDoors,
      roughness: 0.45,
      metalness: 0.35,
    });

    const trailerMats = [
      trailerSideMat,
      trailerSideMat,
      trailerSideMat,
      trailerSideMat,
      trailerRearMat, // +Z faces the player!
      trailerSideMat,
    ];
    const trailer = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.3, 7.6), trailerMats);
    trailer.position.set(0, 2.35, 0.8);
    group.add(trailer);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.35, 2.5), cabMat);
    cab.position.set(0, 1.85, -4.2);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.4, 1.4), cabMat);
    hood.position.set(0, 1.38, -5.8);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 0.15), glassMat);
    windshield.position.set(0, 2.45, -5.45);
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.34, 0.22), bumperMat);
    bumper.position.set(0, 0.64, 4.65);

    // Glowing red taillights + top amber roof clearance lights
    for (const tx of [-1.1, 1.1]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.1), tailMat);
      tl.position.set(tx, 0.86, 4.66);
      group.add(tl);
    }
    const amberMat = new THREE.MeshStandardMaterial({
      color: '#FACC15',
      emissive: '#FACC15',
      emissiveIntensity: 1.8,
    });
    for (const ax of [-1.1, 0, 1.1]) {
      const cl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.12), amberMat);
      cl.position.set(ax, 3.92, 4.62);
      group.add(cl);
    }

    // 6 heavy truck tires
    for (const wz of [-4.8, 1.8, 3.4]) {
      for (const wx of [-1.42, 1.42]) {
        const w = makeWheel(0.56, 0.36, '#94A3B8');
        w.position.set(wx, 0.56, wz);
        group.add(w);
        wheels.push(w);
      }
    }

    group.add(cab, hood, windshield, bumper);
    return { kind, group, wheels };
  }

  // Muscle Sedan OR Flashing Highway Police Cruiser
  const isPolice = kind === 'police';
  addContactShadow(group, textures.shadowDisc, 2.8, 5.4);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: isPolice ? '#18181B' : colorHex,
    roughness: 0.3,
    metalness: 0.55,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: isPolice ? '#F8FAFC' : colorHex,
    roughness: 0.28,
    metalness: 0.5,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.82, 4.55), bodyMat);
  chassis.position.set(0, 0.82, 0);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.72, 2.24), roofMat);
  cabin.position.set(0, 1.54, 0.12);
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.52, 0.12), glassMat);
  rearGlass.position.set(0, 1.52, 1.24);
  rearGlass.rotation.x = -0.22;
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.52, 0.12), glassMat);
  frontGlass.position.set(0, 1.52, -1.0);
  frontGlass.rotation.x = 0.24;

  // Rear chrome bumper + wide glowing taillights + license plate
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.24, 0.2), bumperMat);
  bumper.position.set(0, 0.54, 2.3);
  for (const tx of [-0.76, 0.76]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.1), tailMat);
    tl.position.set(tx, 0.92, 2.28);
    group.add(tl);
  }
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.22, 0.06),
    new THREE.MeshBasicMaterial({ color: '#F8FAFC' })
  );
  plate.position.set(0, 0.86, 2.29);

  // 4 spinning tires
  for (const wz of [-1.42, 1.42]) {
    for (const wx of [-1.14, 1.14]) {
      const w = makeWheel(0.42, 0.28, '#CBD5E1');
      w.position.set(wx, 0.42, wz);
      group.add(w);
      wheels.push(w);
    }
  }

  group.add(chassis, cabin, rearGlass, frontGlass, bumper, plate);

  let policeRedMat: THREE.MeshStandardMaterial | undefined;
  let policeBlueMat: THREE.MeshStandardMaterial | undefined;
  if (isPolice) {
    const barBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 0.14, 0.28),
      new THREE.MeshStandardMaterial({ color: '#09090B', roughness: 0.4 })
    );
    barBase.position.set(0, 1.96, 0.06);
    policeRedMat = new THREE.MeshStandardMaterial({
      color: '#EF4444',
      emissive: '#EF4444',
      emissiveIntensity: 2.2,
    });
    policeBlueMat = new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#2563EB',
      emissiveIntensity: 2.2,
    });
    const redLight = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.26), policeRedMat);
    redLight.position.set(-0.32, 2.02, 0.06);
    const blueLight = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.26), policeBlueMat);
    blueLight.position.set(0.32, 2.02, 0.06);
    group.add(barBase, redLight, blueLight);
  }

  return { kind, group, wheels, policeRedMat, policeBlueMat };
}

export function buildSceneryProp3D(
  kind: RoadsidePropKind,
  textures: PixelTexturePack
): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'house_motel') {
    // 3D Route 66 Desert Motel with red overhanging roof + glowing NEON MOTEL sign!
    const wallMat = new THREE.MeshStandardMaterial({ map: textures.motelWall, roughness: 0.85 });
    const sideMat = new THREE.MeshStandardMaterial({ color: '#C7A683', roughness: 0.88 });
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(9.2, 4.2, 5.4),
      [wallMat, wallMat, sideMat, sideMat, wallMat, wallMat]
    );
    body.position.y = 2.1;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(10.2, 0.55, 6.2),
      new THREE.MeshStandardMaterial({ color: '#B91C1C', roughness: 0.72 })
    );
    roof.position.y = 4.45;
    // Neon rooftop MOTEL sign
    const poleMat = new THREE.MeshStandardMaterial({ color: '#64748B', metalness: 0.7, roughness: 0.4 });
    const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.5, 6), poleMat);
    poleL.position.set(-2.2, 5.2, 0);
    const poleR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.5, 6), poleMat);
    poleR.position.set(2.2, 5.2, 0);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.65, 0.36),
      new THREE.MeshBasicMaterial({ map: textures.motelSign })
    );
    signBoard.position.y = 6.2;
    g.add(body, roof, poleL, poleR, signBoard);
    return g;
  }

  if (kind === 'house_gas') {
    // 3D Retro Route 66 Gas Station (striped canopy + steel pillars + lit shop + red pumps)
    const shopMat = new THREE.MeshStandardMaterial({ map: textures.gasShop, roughness: 0.82 });
    const shopSide = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 });
    const shop = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 3.8, 4.6),
      [shopMat, shopMat, shopSide, shopSide, shopMat, shopMat]
    );
    shop.position.set(0, 1.9, -1.6);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.9, 6.4),
      new THREE.MeshStandardMaterial({ map: textures.gasCanopy, roughness: 0.55 })
    );
    canopy.position.set(0, 4.9, 1.4);

    const pillarMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.6, roughness: 0.35 });
    for (const px of [-3.8, 3.8]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.6, 0.45), pillarMat);
      pillar.position.set(px, 2.3, 3.6);
      g.add(pillar);
    }

    const pumpMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.4 });
    const screenMat = new THREE.MeshBasicMaterial({ color: '#BAE6FD' });
    for (const px of [-1.8, 1.8]) {
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.75, 0.72), pumpMat);
      pump.position.set(px, 0.88, 3.1);
      const scr = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.76), screenMat);
      scr.position.set(px, 1.26, 3.1);
      g.add(pump, scr);
    }

    g.add(shop, canopy);
    return g;
  }

  if (kind === 'house_ranch') {
    // 3D Southwestern Adobe Ranch House with pitched roof, chimney & warm glowing windows
    const wallMat = new THREE.MeshStandardMaterial({ map: textures.ranchWall, roughness: 0.88 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 5.4), wallMat);
    body.position.y = 1.8;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(5.6, 2.6, 4),
      new THREE.MeshStandardMaterial({ color: '#7F1D1D', roughness: 0.82 })
    );
    roof.position.y = 4.9;
    roof.rotation.y = Math.PI / 4;
    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 2.4, 0.95),
      new THREE.MeshStandardMaterial({ color: '#9A3412', roughness: 0.9 })
    );
    chimney.position.set(2.1, 5.1, -0.8);
    g.add(body, roof, chimney);
    return g;
  }

  if (kind === 'tree_pine') {
    // 3D Multi-Tier Pixel Pine Tree
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.45, 2.4, 7),
      new THREE.MeshStandardMaterial({ map: textures.pineBark, roughness: 0.92 })
    );
    trunk.position.y = 1.2;
    const leafMat = new THREE.MeshStandardMaterial({ map: textures.pineLeaves, roughness: 0.86 });
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.3, 2.8, 7), leafMat);
    c1.position.y = 3.1;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.5, 7), leafMat);
    c2.position.y = 4.9;
    const c3 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.0, 7), leafMat);
    c3.position.y = 6.5;
    g.add(trunk, c1, c2, c3);
    return g;
  }

  if (kind === 'tree_palm') {
    // 3D Desert Oasis Palm Tree with curved segmented trunk & arching fronds
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.9 });
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3 - i * 0.015, 1.2, 6), trunkMat);
      seg.position.set(Math.sin(i * 0.35) * 0.55, 0.6 + i * 1.1, 0);
      seg.rotation.z = -Math.cos(i * 0.35) * 0.14;
      g.add(seg);
    }
    const frondMat = new THREE.MeshStandardMaterial({ color: '#16A34A', roughness: 0.78 });
    const crownX = Math.sin(5 * 0.35) * 0.55;
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.72), frondMat);
      frond.position.set(crownX + Math.cos(ang) * 1.25, 6.85, Math.sin(ang) * 1.25);
      frond.rotation.y = -ang;
      frond.rotation.z = -0.34;
      g.add(frond);
    }
    return g;
  }

  if (kind === 'tree_cactus') {
    // 3D Ribbed Saguaro Cactus with arms + desert blossom
    const cacMat = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.85 });
    const main = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 4.4, 8), cacMat);
    main.position.y = 2.2;
    const armL1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.2, 7), cacMat);
    armL1.rotation.z = Math.PI / 2;
    armL1.position.set(-0.75, 2.4, 0);
    const armL2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.5, 7), cacMat);
    armL2.position.set(-1.25, 3.05, 0);
    const armR1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.1, 7), cacMat);
    armR1.rotation.z = Math.PI / 2;
    armR1.position.set(0.7, 1.8, 0);
    const armR2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.6, 7), cacMat);
    armR2.position.set(1.15, 2.5, 0);
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 6, 6),
      new THREE.MeshBasicMaterial({ color: '#FACC15' })
    );
    bloom.position.y = 4.45;
    g.add(main, armL1, armL2, armR1, armR2, bloom);
    return g;
  }

  if (kind === 'prop_lamp') {
    // 3D Highway Sodium Street Lamp with glowing amber bulb
    const steelMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.72, roughness: 0.35 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 7.6, 6), steelMat);
    pole.position.y = 3.8;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.18), steelMat);
    arm.position.set(1.1, 7.5, 0);
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.24, 0.46),
      new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.4 })
    );
    head.position.set(2.15, 7.45, 0);
    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.16, 0.36),
      new THREE.MeshBasicMaterial({ color: '#FEF08A' })
    );
    bulb.position.set(2.15, 7.3, 0);
    g.add(pole, arm, head, bulb);
    return g;
  }

  if (kind === 'prop_billboard') {
    // 3D Route 66 Highway Billboard
    const postMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6, roughness: 0.45 });
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.6, 0.32), postMat);
    postL.position.set(-2.2, 2.3, 0);
    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.6, 0.32), postMat);
    postR.position.set(2.2, 2.3, 0);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 3.6, 0.36),
      new THREE.MeshBasicMaterial({ map: textures.billboard })
    );
    board.position.y = 5.4;
    g.add(postL, postR, board);
    return g;
  }

  // prop_rock: Multi-faceted Southwestern Red-Rock Mesa Boulder
  const rockMat = new THREE.MeshStandardMaterial({ color: '#9A3412', roughness: 0.92 });
  const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 0), rockMat);
  r1.scale.set(1.3, 0.78, 1.1);
  r1.position.y = 1.15;
  const r2 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.1, 0),
    new THREE.MeshStandardMaterial({ color: '#7C2D12', roughness: 0.95 })
  );
  r2.position.set(1.35, 0.72, 0.45);
  g.add(r1, r2);
  return g;
}

export function buildPickup3D(
  kind: 'bat' | 'hockey' | 'gun' | 'grenade' | 'nitro',
  textures: PixelTexturePack
): THREE.Group {
  const g = new THREE.Group();
  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 1.05, 1.05),
    new THREE.MeshStandardMaterial({
      map: textures.pickupCrates[kind],
      roughness: 0.35,
      metalness: 0.25,
      emissive:
        kind === 'nitro'
          ? '#4D7C0F'
          : kind === 'grenade'
            ? '#991B1B'
            : kind === 'gun'
              ? '#9A3412'
              : '#854D0E',
      emissiveIntensity: 0.45,
    })
  );
  crate.position.y = 1.1;

  const ringColor =
    kind === 'nitro'
      ? '#84CC16'
      : kind === 'grenade'
        ? '#EF4444'
        : kind === 'gun'
          ? '#F97316'
          : kind === 'hockey'
            ? '#38BDF8'
            : '#FACC15';
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.92, 14),
    new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;

  g.add(crate, ring);
  return g;
}
