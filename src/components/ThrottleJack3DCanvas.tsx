import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GENERATED_ASSETS } from '../central/assets';
import {
  BIKE_TIERS,
  getRoadCurveAt,
  getRoadHillAt,
  type BikeRaceState,
  type BikeRacer,
  type BikeTierId,
  type BikeWeaponId,
} from '../game/bikeEngine';
import {
  buildMotorcycle3D,
  buildPickup3D,
  buildSceneryProp3D,
  buildTrafficVehicle3D,
  type MotorcycleRig3D,
  type TrafficRig3D,
} from '../game/bikeModels3D';
import { createPixelTexturePack } from '../game/bikeTextures3D';

export interface OnlineGhostRacer {
  id: string;
  name: string;
  bikeId: string;
  distance: number;
  x: number;
  speedMph: number;
}

export interface ThrottleJack3DCanvasProps {
  stateRef: React.MutableRefObject<BikeRaceState>;
  ghostsRef: React.MutableRefObject<OnlineGhostRacer[]>;
  phase: 'title' | 'playing' | 'paused' | 'gameover';
  renderVersion: number;
}

const ROAD_HALF_WIDTH = 6.2; // World meters corresponding to x = +/- 1.0
const ROAD_SPAN_NEAR = 18;
const ROAD_SPAN_FAR = -232;
const ROAD_SEGMENTS_Z = 60;
const VISIBLE_AHEAD = 225;
const VISIBLE_BEHIND = 14;

/** Compute curved highway horizontal offset & gentle rolling hill offset at `dz` meters ahead of player */
function sampleTrackOffset(
  baseDist: number,
  dz: number
): { curveX: number; hillY: number } {
  const clampedDz = Math.max(-18, Math.min(240, dz));
  // Integral-like smooth quadratic bend so near road stays straight under tires and curves naturally into horizon
  const c0 = getRoadCurveAt(baseDist);
  const cMid = getRoadCurveAt(baseDist + clampedDz * 0.55);
  const bend = (c0 * 0.4 + cMid * 0.6);
  const curveX = clampedDz > 0 ? bend * (clampedDz * clampedDz) * 0.00115 : 0;

  const h0 = getRoadHillAt(baseDist);
  const hAt = getRoadHillAt(baseDist + clampedDz);
  // Keep near ground at y = 0 and gently roll further hills
  const hillY = clampedDz > 0 ? (hAt - h0) * Math.min(1, clampedDz / 90) * 2.2 : 0;
  return { curveX, hillY };
}

function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        for (const m of mesh.material) m.dispose();
      } else {
        mesh.material.dispose();
      }
    }
  });
}

function animateMotorcycleRig(
  rig: MotorcycleRig3D,
  racer: BikeRacer,
  elapsedSec: number,
  dt: number
): void {
  // Spin both tires proportional to speed
  const wheelSpin = racer.speedMph * 0.447 * dt * 2.2;
  for (const w of rig.wheels) {
    w.rotation.x -= wheelSpin;
  }

  // Lean into lateral turns, wheelie during Nitro/Post-Jack surge, leap during Hijack, tumble when wrecked
  const targetRoll = racer.state === 'wrecked' ? 1.25 : -racer.vx * 0.24;
  rig.bodyPivot.rotation.z += (targetRoll - rig.bodyPivot.rotation.z) * Math.min(1, dt * 12);

  let targetPitch = 0;
  let targetY = 0;
  if (racer.state === 'nitro' || racer.postJackBoostTimer > 0) {
    targetPitch = 0.22;
    targetY = 0.08 + Math.sin(elapsedSec * 28) * 0.03;
  } else if (racer.state === 'hijackLeap') {
    const t = 1 - Math.min(1, racer.stateTimer / 0.45);
    targetY = Math.sin(t * Math.PI) * 2.4;
    targetPitch = 0.36;
  } else if (racer.state === 'wrecked') {
    targetY = 0.22;
    rig.bodyPivot.rotation.y += dt * 7.5;
  } else {
    rig.bodyPivot.rotation.y += (0 - rig.bodyPivot.rotation.y) * Math.min(1, dt * 10);
  }
  rig.bodyPivot.rotation.x += (targetPitch - rig.bodyPivot.rotation.x) * Math.min(1, dt * 10);
  rig.bodyPivot.position.y = targetY;

  // Toggle Nitro / Post-Jack / Turbine exhaust flames
  const showFlame =
    racer.state === 'nitro' ||
    racer.postJackBoostTimer > 0 ||
    (racer.bikeId === 'apex-phantom' && racer.speedMph > 125);
  const pulse = 0.85 + Math.sin(elapsedSec * 42) * 0.28;
  for (const fl of rig.nitroFlames) {
    fl.visible = showFlame && racer.state !== 'wrecked';
    if (fl.visible) {
      fl.scale.set(1, 1, pulse);
    }
  }

  // Articulated 3D Weapon visibility & swing animation!
  const weapons: BikeWeaponId[] = ['bat', 'hockey', 'gun', 'grenade'];
  for (const w of weapons) {
    rig.rightWeapons[w].visible = false;
    rig.leftWeapons[w].visible = false;
  }
  rig.muzzleFlash.visible = false;

  // Reset arms to handlebars default
  rig.armRightPivot.rotation.set(0, 0, 0);
  rig.armLeftPivot.rotation.set(0, 0, 0);

  if (racer.state === 'attackRight') {
    const meleeW: BikeWeaponId = racer.weapon === 'hockey' ? 'hockey' : 'bat';
    rig.rightWeapons[meleeW].visible = true;
    const swingProgress = 1 - Math.min(1, racer.stateTimer / 0.26);
    rig.armRightPivot.rotation.y = -1.25 + swingProgress * 2.1;
    rig.armRightPivot.rotation.z = -0.35;
  } else if (racer.state === 'attackLeft') {
    const meleeW: BikeWeaponId = racer.weapon === 'hockey' ? 'hockey' : 'bat';
    rig.leftWeapons[meleeW].visible = true;
    const swingProgress = 1 - Math.min(1, racer.stateTimer / 0.26);
    rig.armLeftPivot.rotation.y = 1.25 - swingProgress * 2.1;
    rig.armLeftPivot.rotation.z = 0.35;
  } else if (racer.state === 'shoot') {
    rig.rightWeapons.gun.visible = true;
    rig.armRightPivot.rotation.x = 0.22;
    rig.armRightPivot.rotation.y = -0.1;
    rig.muzzleFlash.visible = racer.stateTimer > 0.14;
    rig.muzzleFlash.rotation.z = elapsedSec * 25;
  } else if (racer.state === 'throwGrenade') {
    rig.rightWeapons.grenade.visible = true;
    const p = 1 - Math.min(1, racer.stateTimer / 0.28);
    rig.armRightPivot.rotation.x = 1.15 - p * 1.4;
  } else if (racer.state === 'windup') {
    const meleeW: BikeWeaponId = racer.weapon === 'hockey' ? 'hockey' : 'bat';
    if (racer.windupSide === 'left') {
      rig.leftWeapons[meleeW].visible = true;
      rig.armLeftPivot.rotation.z = 0.95;
    } else {
      rig.rightWeapons[meleeW].visible = true;
      rig.armRightPivot.rotation.z = -0.95;
    }
  } else if (racer.isPlayer) {
    // Player always shows currently equipped weapon holstered/readied on right side for instant visual clarity!
    rig.rightWeapons[racer.weapon].visible = true;
    if (racer.weapon === 'bat' || racer.weapon === 'hockey') {
      rig.armRightPivot.rotation.z = -0.18;
    } else if (racer.weapon === 'gun') {
      rig.armRightPivot.rotation.x = 0.1;
    }
  }

  // Hit-flash white emissive burst
  const flashing = racer.hitFlashTimer > 0;
  for (let i = 0; i < rig.bodyMaterials.length; i++) {
    const m = rig.bodyMaterials[i];
    if (flashing) {
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity = 0.85;
    } else {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
    }
  }
}

function drawRoute66MiniMap(
  ctx: CanvasRenderingContext2D,
  w: number,
  state: BikeRaceState
): void {
  const mapW = 132;
  const mapH = 148;
  const mx = w - mapW - 14;
  const my = 68;

  ctx.save();
  ctx.fillStyle = 'rgba(14, 10, 20, 0.86)';
  ctx.fillRect(mx, my, mapW, mapH);
  ctx.strokeStyle = '#EA580C';
  ctx.lineWidth = 2;
  ctx.strokeRect(mx, my, mapW, mapH);

  ctx.font = 'bold 10px monospace';
  ctx.fillStyle = '#84CC16';
  ctx.textAlign = 'left';
  ctx.fillText('ROUTE 66 MAP', mx + 8, my + 14);

  const pathTop = my + 24;
  const pathBot = my + mapH - 12;
  const pathH = pathBot - pathTop;
  const midX = mx + mapW / 2;

  const mapPoint = (dist: number) => {
    const t = Math.max(0, Math.min(1, dist / state.finishDistance));
    const py = pathBot - t * pathH;
    const px = midX + getRoadCurveAt(dist) * 34;
    return { x: px, y: py };
  };

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const pt = mapPoint((i / 24) * state.finishDistance);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();

  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 3]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Checkered Finish line
  const fin = mapPoint(state.finishDistance);
  for (let i = -2; i <= 2; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#09090B';
    ctx.fillRect(fin.x + i * 3, fin.y - 3, 3, 3);
    ctx.fillStyle = i % 2 === 0 ? '#09090B' : '#FFFFFF';
    ctx.fillRect(fin.x + i * 3, fin.y, 3, 3);
  }

  // Rivals dots colored by their bike tier!
  for (const r of state.rivals) {
    const pt = mapPoint(r.distance);
    ctx.fillStyle = BIKE_TIERS[r.bikeId].color;
    ctx.beginPath();
    ctx.arc(pt.x + r.x * 4, pt.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Player lime triangle arrow
  const pPt = mapPoint(state.player.distance);
  ctx.fillStyle = '#84CC16';
  ctx.beginPath();
  ctx.moveTo(pPt.x, pPt.y - 6);
  ctx.lineTo(pPt.x - 5, pPt.y + 4);
  ctx.lineTo(pPt.x + 5, pPt.y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.restore();
}

export const ThrottleJack3DCanvas: React.FC<ThrottleJack3DCanvasProps> = ({
  stateRef,
  ghostsRef,
  phase,
  renderVersion,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const hudCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const renderVersionRef = useRef(renderVersion);
  renderVersionRef.current = renderVersion;

  useEffect(() => {
    const container = mountRef.current;
    const hudCanvas = hudCanvasRef.current;
    if (!container || !hudCanvas) return;

    const hudCtx = hudCanvas.getContext('2d');
    if (!hudCtx) return;

    // 1. Detect Software WebGL (SwiftShader / llvmpipe) to pace frames safely on headless browsers
    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const glProbe = probe.getContext('webgl2') || probe.getContext('webgl');
      if (glProbe) {
        const dbg = glProbe.getExtension('WEBGL_debug_renderer_info');
        const rendererStr = dbg
          ? String(glProbe.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
          : String(glProbe.getParameter(glProbe.RENDERER));
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
      }
    } catch {
      isSoftwareGl = false;
    }

    // 2. Three.js Renderer (transparent alpha so our crisp pixel canyon mountain sky shows seamlessly behind horizon!)
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 3. Scene, Warm Sunset Canyon Fog, Camera & Studio-Grade Environment Reflections
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog('#2E1410', 95, 222);

    const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.25, 290);
    camera.position.set(0, 3.65, 7.55);
    camera.lookAt(0, 1.55, -28);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    // Warm Golden-Hour Sunset Key Light + Cool Indigo Sky / Warm Terracotta Ground Hemisphere Light
    const hemiLight = new THREE.HemisphereLight('#FDBA74', '#431407', 1.15);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFE4B5', 1.9);
    sunLight.position.set(-22, 34, -45);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#FB923C', 0.85);
    rimLight.position.set(18, 12, 20);
    scene.add(rimLight);

    // 4. Procedural Pixel-Art Textures & Curved 3D Highway + Canyon Ground Meshes
    const textures = createPixelTexturePack();

    const roadLen = ROAD_SPAN_NEAR - ROAD_SPAN_FAR; // 250m
    const roadGeo = new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2.18, roadLen, 6, ROAD_SEGMENTS_Z);
    roadGeo.rotateX(-Math.PI / 2);
    roadGeo.translate(0, 0, (ROAD_SPAN_NEAR + ROAD_SPAN_FAR) / 2);
    const roadBasePos = new Float32Array(roadGeo.attributes.position.array);
    const roadMat = new THREE.MeshStandardMaterial({
      map: textures.road,
      roughness: 0.86,
      metalness: 0.08,
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    scene.add(roadMesh);

    const desertGeo = new THREE.PlaneGeometry(250, roadLen, 10, ROAD_SEGMENTS_Z);
    desertGeo.rotateX(-Math.PI / 2);
    desertGeo.translate(0, -0.06, (ROAD_SPAN_NEAR + ROAD_SPAN_FAR) / 2);
    const desertBasePos = new Float32Array(desertGeo.attributes.position.array);
    const desertMat = new THREE.MeshStandardMaterial({
      map: textures.desert,
      roughness: 0.96,
      metalness: 0.02,
    });
    const desertMesh = new THREE.Mesh(desertGeo, desertMat);
    scene.add(desertMesh);

    // 5. Dynamic World Entity Rig Pools
    let playerRig: MotorcycleRig3D = buildMotorcycle3D(
      stateRef.current.player.bikeId,
      true,
      textures
    );
    scene.add(playerRig.group);

    const rivalRigs = new Map<string, MotorcycleRig3D>();
    const ghostRigs = new Map<string, MotorcycleRig3D>();
    const trafficRigs = new Map<string, TrafficRig3D>();
    const sceneryRigs = new Map<string, THREE.Group>();
    const pickupRigs = new Map<string, THREE.Group>();
    const projectileMeshes = new Map<string, THREE.Object3D>();
    const explosionMeshes = new Map<string, THREE.Group>();

    // Shared projectile & explosion geometries/materials (zero per-frame allocations!)
    const bulletGeo = new THREE.BoxGeometry(0.16, 0.16, 1.35);
    const bulletMat = new THREE.MeshBasicMaterial({ color: '#FEF08A' });
    const grenadeGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const grenadeMat = new THREE.MeshStandardMaterial({
      color: '#EF4444',
      emissive: '#F97316',
      emissiveIntensity: 0.9,
    });
    const expCoreGeo = new THREE.IcosahedronGeometry(1.1, 1);
    const expCoreMat = new THREE.MeshBasicMaterial({
      color: '#FEF08A',
      transparent: true,
      opacity: 0.92,
    });
    const expShellGeo = new THREE.IcosahedronGeometry(1.8, 1);
    const expShellMat = new THREE.MeshBasicMaterial({
      color: '#F97316',
      transparent: true,
      opacity: 0.62,
      wireframe: false,
    });

    // Reusable temp vectors for HUD 3D-to-2D projection
    const projVec = new THREE.Vector3();

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      hudCanvas.width = Math.floor(w * dpr);
      hudCanvas.height = Math.floor(h * dpr);
      hudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    window.addEventListener('resize', syncSize);

    // Software-WebGL GPU completion breather helper (prevents SwiftShader starvation)
    const glCtx = renderer.getContext();
    const afterDraw = (fn: () => void) => {
      if (!isSoftwareGl) {
        rafId = window.requestAnimationFrame(fn);
        return;
      }
      if (glCtx instanceof WebGL2RenderingContext) {
        const fence = glCtx.fenceSync(glCtx.SYNC_GPU_COMMANDS_COMPLETE, 0);
        glCtx.flush();
        const poll = () => {
          if (disposed) {
            if (fence) glCtx.deleteSync(fence);
            return;
          }
          if (!fence || glCtx.clientWaitSync(fence, 0, 0) !== glCtx.TIMEOUT_EXPIRED) {
            if (fence) glCtx.deleteSync(fence);
            timeoutId = window.setTimeout(fn, 70);
          } else {
            timeoutId = window.setTimeout(poll, 16);
          }
        };
        poll();
      } else {
        timeoutId = window.setTimeout(fn, 80);
      }
    };

    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    let lastNow = performance.now();
    let camX = 0;
    let camFov = 60;
    let lastRenderVer = renderVersionRef.current;

    const clearDynamicPools = () => {
      for (const r of rivalRigs.values()) {
        scene.remove(r.group);
        disposeObject3D(r.group);
      }
      rivalRigs.clear();
      for (const t of trafficRigs.values()) {
        scene.remove(t.group);
        disposeObject3D(t.group);
      }
      trafficRigs.clear();
      for (const s of sceneryRigs.values()) {
        scene.remove(s);
        disposeObject3D(s);
      }
      sceneryRigs.clear();
      for (const p of pickupRigs.values()) {
        scene.remove(p);
        disposeObject3D(p);
      }
      pickupRigs.clear();
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;

      const st = stateRef.current;
      const player = st.player;

      // Clean pools if race restarted
      if (renderVersionRef.current !== lastRenderVer) {
        lastRenderVer = renderVersionRef.current;
        clearDynamicPools();
      }

      // Swap Player 3D Motorcycle Model instantly when player HIJACKS a faster enemy bike!
      if (playerRig.tier !== player.bikeId) {
        scene.remove(playerRig.group);
        disposeObject3D(playerRig.group);
        playerRig = buildMotorcycle3D(player.bikeId, true, textures);
        scene.add(playerRig.group);
      }

      // 1. Scroll Pixel Road & Desert Ground UV + Bend 3D Highway Vertices into the Canyon Horizon!
      textures.road.offset.y = -(player.distance * 0.095) % 1;
      textures.desert.offset.y = -(player.distance * 0.095) % 1;

      const roadAttr = roadGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < roadAttr.count; i++) {
        const bx = roadBasePos[i * 3];
        const by = roadBasePos[i * 3 + 1];
        const bz = roadBasePos[i * 3 + 2];
        const dz = -bz;
        const { curveX, hillY } = sampleTrackOffset(player.distance, dz);
        roadAttr.setXYZ(i, bx + curveX, by + hillY, bz);
      }
      roadAttr.needsUpdate = true;

      const desertAttr = desertGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < desertAttr.count; i++) {
        const bx = desertBasePos[i * 3];
        const by = desertBasePos[i * 3 + 1];
        const bz = desertBasePos[i * 3 + 2];
        const dz = -bz;
        const { curveX, hillY } = sampleTrackOffset(player.distance, dz);
        desertAttr.setXYZ(i, bx + curveX, by + hillY, bz);
      }
      desertAttr.needsUpdate = true;

      // 2. Position & Animate Player 3D Motorcycle
      const playerWorldX = player.x * ROAD_HALF_WIDTH;
      playerRig.group.position.set(playerWorldX, 0, 0);
      animateMotorcycleRig(playerRig, player, st.elapsedSec, dt);

      // 3. Position & Animate All 5 Distinct Gang Rivals
      const activeRivalIds = new Set<string>();
      for (const r of st.rivals) {
        const dz = r.distance - player.distance;
        if (dz < -VISIBLE_BEHIND || dz > VISIBLE_AHEAD) continue;
        activeRivalIds.add(r.id);

        let rig = rivalRigs.get(r.id);
        if (!rig || rig.tier !== r.bikeId) {
          if (rig) {
            scene.remove(rig.group);
            disposeObject3D(rig.group);
          }
          rig = buildMotorcycle3D(r.bikeId, false, textures);
          rivalRigs.set(r.id, rig);
          scene.add(rig.group);
        }

        const { curveX, hillY } = sampleTrackOffset(player.distance, dz);
        rig.group.position.set(r.x * ROAD_HALF_WIDTH + curveX, hillY, -dz);
        animateMotorcycleRig(rig, r, st.elapsedSec, dt);
      }
      for (const [id, rig] of rivalRigs.entries()) {
        if (!activeRivalIds.has(id)) {
          scene.remove(rig.group);
          disposeObject3D(rig.group);
          rivalRigs.delete(id);
        }
      }

      // 4. Online Ghost Racers
      const activeGhostIds = new Set<string>();
      for (const g of ghostsRef.current) {
        const dz = g.distance - player.distance;
        if (dz < -VISIBLE_BEHIND || dz > VISIBLE_AHEAD) continue;
        activeGhostIds.add(g.id);
        const tier: BikeTierId =
          g.bikeId in BIKE_TIERS ? (g.bikeId as BikeTierId) : 'royal-bullet';
        let rig = ghostRigs.get(g.id);
        if (!rig || rig.tier !== tier) {
          if (rig) {
            scene.remove(rig.group);
            disposeObject3D(rig.group);
          }
          rig = buildMotorcycle3D(tier, false, textures);
          ghostRigs.set(g.id, rig);
          scene.add(rig.group);
        }
        const { curveX, hillY } = sampleTrackOffset(player.distance, dz);
        rig.group.position.set(g.x * ROAD_HALF_WIDTH + curveX, hillY, -dz);
      }
      for (const [id, rig] of ghostRigs.entries()) {
        if (!activeGhostIds.has(id)) {
          scene.remove(rig.group);
          disposeObject3D(rig.group);
          ghostRigs.delete(id);
        }
      }

      // 5. Highway 3D Traffic (Muscle Cars, Flashing Police Cruisers, 18-Wheelers & Boost Pads)
      const activeHazardIds = new Set<string>();
      const policePhase = Math.floor(st.elapsedSec * 7) % 2 === 0;
      for (const hz of st.hazards) {
        const dz = hz.distance - player.distance;
        if (dz < -VISIBLE_BEHIND || dz > VISIBLE_AHEAD) continue;
        activeHazardIds.add(hz.id);

        let rig = trafficRigs.get(hz.id);
        if (!rig) {
          rig = buildTrafficVehicle3D(hz.kind, hz.color, textures);
          trafficRigs.set(hz.id, rig);
          scene.add(rig.group);
        }
        const { curveX, hillY } = sampleTrackOffset(player.distance, dz);
        rig.group.position.set(hz.x * ROAD_HALF_WIDTH + curveX, hillY, -dz);

        const spin = hz.speedMph * 0.447 * dt * 1.9;
        for (const w of rig.wheels) w.rotation.x -= spin;

        if (rig.policeRedMat && rig.policeBlueMat) {
          rig.policeRedMat.emissiveIntensity = policePhase ? 3.2 : 0.25;
          rig.policeBlueMat.emissiveIntensity = policePhase ? 0.25 : 3.2;
        }
      }
      for (const [id, rig] of trafficRigs.entries()) {
        if (!activeHazardIds.has(id)) {
          scene.remove(rig.group);
          disposeObject3D(rig.group);
          trafficRigs.delete(id);
        }
      }

      // 6. Floating Rotating 3D Weapon, Grenade & Nitro Pickups
      const activePickupIds = new Set<string>();
      for (const pk of st.pickups) {
        if (pk.collected) continue;
        const dz = pk.distance - player.distance;
        if (dz < -VISIBLE_BEHIND || dz > VISIBLE_AHEAD) continue;
        activePickupIds.add(pk.id);

        let mesh = pickupRigs.get(pk.id);
        if (!mesh) {
          mesh = buildPickup3D(pk.kind, textures);
          pickupRigs.set(pk.id, mesh);
          scene.add(mesh);
        }
        const { curveX, hillY } = sampleTrackOffset(player.distance, dz);
        mesh.position.set(pk.x * ROAD_HALF_WIDTH + curveX, hillY, -dz);
        const crate = mesh.children[0];
        if (crate) {
          crate.rotation.y = st.elapsedSec * 2.4;
          crate.position.y = 1.15 + Math.sin(st.elapsedSec * 4.5 + pk.distance) * 0.2;
        }
      }
      for (const [id, mesh] of pickupRigs.entries()) {
        if (!activePickupIds.has(id)) {
          scene.remove(mesh);
          disposeObject3D(mesh);
          pickupRigs.delete(id);
        }
      }

      // 7. 3D Roadside Buildings (Motels, Gas Stations, Ranch Houses), Trees, Lamps & Billboards
      const activeSceneryIds = new Set<string>();
      for (const prop of st.scenery) {
        const dz = prop.distance - player.distance;
        if (dz < -VISIBLE_BEHIND || dz > VISIBLE_AHEAD) continue;
        activeSceneryIds.add(prop.id);

        let mesh = sceneryRigs.get(prop.id);
        if (!mesh) {
          mesh = buildSceneryProp3D(prop.kind, textures);
          mesh.scale.setScalar(prop.scale);
          // Orient roadside buildings & street lamps neatly toward the highway!
          if (prop.kind === 'prop_lamp') {
            mesh.rotation.y = prop.side === -1 ? 0 : Math.PI;
          } else if (prop.kind === 'house_motel' || prop.kind === 'house_gas' || prop.kind === 'house_ranch') {
            mesh.rotation.y = prop.side === -1 ? Math.PI * 0.16 : -Math.PI * 0.16;
          }
          sceneryRigs.set(prop.id, mesh);
          scene.add(mesh);
        }
        const { curveX, hillY } = sampleTrackOffset(player.distance, dz);
        const worldX = prop.side * (ROAD_HALF_WIDTH + prop.offset * 5.2) + curveX;
        mesh.position.set(worldX, hillY, -dz);
      }
      for (const [id, mesh] of sceneryRigs.entries()) {
        if (!activeSceneryIds.has(id)) {
          scene.remove(mesh);
          disposeObject3D(mesh);
          sceneryRigs.delete(id);
        }
      }

      // 8. 3D Shotgun Tracers & Arcing Spinning Molotov/Frag Grenades
      const activePrjIds = new Set<string>();
      for (const prj of st.projectiles) {
        const dz = prj.distance - player.distance;
        if (dz < -10 || dz > VISIBLE_AHEAD) continue;
        activePrjIds.add(prj.id);
        let mesh = projectileMeshes.get(prj.id);
        if (!mesh) {
          mesh = new THREE.Mesh(
            prj.kind === 'grenade' ? grenadeGeo : bulletGeo,
            prj.kind === 'grenade' ? grenadeMat : bulletMat
          );
          projectileMeshes.set(prj.id, mesh);
          scene.add(mesh);
        }
        const { curveX, hillY } = sampleTrackOffset(player.distance, dz);
        mesh.position.set(prj.x * ROAD_HALF_WIDTH + curveX, hillY + prj.y, -dz);
        if (prj.kind === 'grenade') {
          mesh.rotation.x += dt * 10;
          mesh.rotation.z += dt * 8;
        }
      }
      for (const [id, mesh] of projectileMeshes.entries()) {
        if (!activePrjIds.has(id)) {
          scene.remove(mesh);
          projectileMeshes.delete(id);
        }
      }

      // 9. Fiery 3D Molotov / Frag Explosions
      const activeExpIds = new Set<string>();
      for (const exp of st.explosions) {
        const dz = exp.distance - player.distance;
        if (dz < -10 || dz > VISIBLE_AHEAD) continue;
        activeExpIds.add(exp.id);
        let eg = explosionMeshes.get(exp.id);
        if (!eg) {
          eg = new THREE.Group();
          eg.add(new THREE.Mesh(expCoreGeo, expCoreMat), new THREE.Mesh(expShellGeo, expShellMat));
          explosionMeshes.set(exp.id, eg);
          scene.add(eg);
        }
        const t = 1 - exp.lifeSec / exp.maxLifeSec;
        const { curveX, hillY } = sampleTrackOffset(player.distance, dz);
        eg.position.set(exp.x * ROAD_HALF_WIDTH + curveX, hillY + 1.4 + t * 1.2, -dz);
        const s = 0.7 + t * 3.4;
        eg.scale.setScalar(s);
        eg.rotation.y = t * 5;
      }
      for (const [id, eg] of explosionMeshes.entries()) {
        if (!activeExpIds.has(id)) {
          scene.remove(eg);
          explosionMeshes.delete(id);
        }
      }

      // 10. Dynamic Spring-Damped 3D Chase Camera + Speed FOV Surge + Trauma Shake
      const damp = 1 - Math.exp(-9 * dt);
      const targetCamX = playerWorldX * 0.78;
      camX += (targetCamX - camX) * damp;

      const boosting = player.state === 'nitro' || player.postJackBoostTimer > 0;
      const targetFov = boosting ? 73 : 58 + Math.min(10, (player.speedMph - 80) * 0.08);
      camFov += (targetFov - camFov) * (1 - Math.exp(-6 * dt));
      if (Math.abs(camera.fov - camFov) > 0.05) {
        camera.fov = camFov;
        camera.updateProjectionMatrix();
      }

      const shakeAmp = st.shakeTrauma * st.shakeTrauma * 0.55;
      const shakeX = shakeAmp > 0.005 ? (Math.random() - 0.5) * shakeAmp : 0;
      const shakeY = shakeAmp > 0.005 ? (Math.random() - 0.5) * shakeAmp : 0;

      camera.position.set(camX + shakeX, 3.65 + shakeY, 7.55);
      camera.lookAt(camX * 0.65, 1.5, -28);
      // Subtle banking into highway turns
      camera.rotation.z = -player.vx * 0.032;

      renderer.render(scene, camera);

      // 11. Lightweight 2D HUD Overlay: Projected Rival Badges, [E] HIJACK Reticle, Callouts & Route 66 Mini-Map
      const rect = container.getBoundingClientRect();
      const vw = rect.width;
      const vh = rect.height;
      hudCtx.clearRect(0, 0, vw, vh);

      // Projected Rival Labels, Armor Bars & Pulsing [E] JACK BIKE Reticle
      for (const r of st.rivals) {
        const dz = r.distance - player.distance;
        if (dz < -2 || dz > 145) continue;
        const { curveX, hillY } = sampleTrackOffset(player.distance, dz);
        projVec.set(r.x * ROAD_HALF_WIDTH + curveX, hillY + 2.65, -dz);
        projVec.project(camera);
        if (projVec.z > 1) continue;

        const sx = (projVec.x * 0.5 + 0.5) * vw;
        const sy = (-projVec.y * 0.5 + 0.5) * vh;
        const spec = BIKE_TIERS[r.bikeId];
        const isJackTarget = st.hijackCandidateId === r.id;

        hudCtx.save();
        hudCtx.textAlign = 'center';
        hudCtx.font = 'bold 11px monospace';
        const label = `${r.name} · ${spec.category}`;
        const tw = hudCtx.measureText(label).width + 14;
        hudCtx.fillStyle = 'rgba(12, 10, 18, 0.82)';
        hudCtx.fillRect(sx - tw / 2, sy - 22, tw, 16);
        hudCtx.strokeStyle = isJackTarget ? '#84CC16' : spec.color;
        hudCtx.lineWidth = 1.5;
        hudCtx.strokeRect(sx - tw / 2, sy - 22, tw, 16);
        hudCtx.fillStyle = '#F8FAFC';
        hudCtx.fillText(label, sx, sy - 10);

        // Armor bar
        const barW = 54;
        const armorRatio = Math.max(0, Math.min(1, r.armor / r.maxArmor));
        hudCtx.fillStyle = '#18181B';
        hudCtx.fillRect(sx - barW / 2, sy - 4, barW, 5);
        hudCtx.fillStyle = armorRatio <= 0.65 ? '#84CC16' : '#F97316';
        hudCtx.fillRect(sx - barW / 2, sy - 4, barW * armorRatio, 5);

        if (isJackTarget) {
          const pulseScale = 1 + Math.sin(st.elapsedSec * 14) * 0.08;
          hudCtx.translate(sx, sy - 36);
          hudCtx.scale(pulseScale, pulseScale);
          hudCtx.fillStyle = '#84CC16';
          hudCtx.fillRect(-52, -10, 104, 18);
          hudCtx.fillStyle = '#09090B';
          hudCtx.font = '900 11px monospace';
          hudCtx.fillText('[E] JACK BIKE!', 0, 3);
        }
        hudCtx.restore();
      }

      // Floating 3D-Projected Combat Callouts
      for (const cal of st.callouts) {
        const dz = cal.distance - player.distance;
        const { curveX, hillY } = sampleTrackOffset(player.distance, Math.max(0, dz));
        const t = 1 - cal.lifeSec / cal.maxLifeSec;
        projVec.set(cal.x * ROAD_HALF_WIDTH + curveX, hillY + 2.4 + t * 1.8, -Math.max(0, dz));
        projVec.project(camera);
        if (projVec.z > 1) continue;

        const sx = (projVec.x * 0.5 + 0.5) * vw;
        const sy = (-projVec.y * 0.5 + 0.5) * vh;
        hudCtx.save();
        hudCtx.globalAlpha = Math.max(0, cal.lifeSec / cal.maxLifeSec);
        hudCtx.font = '900 14px monospace';
        hudCtx.textAlign = 'center';
        hudCtx.fillStyle = '#09090B';
        hudCtx.fillText(cal.text, sx + 2, sy + 2);
        hudCtx.fillStyle = cal.color;
        hudCtx.fillText(cal.text, sx, sy);
        hudCtx.restore();
      }

      // Live Route 66 Mini-Map (visible during live race)
      if (phaseRef.current !== 'title') {
        drawRoute66MiniMap(hudCtx, vw, st);
      }

      // Schedule next frame safely
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      window.removeEventListener('resize', syncSize);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (timeoutId) window.clearTimeout(timeoutId);

      clearDynamicPools();
      for (const g of ghostRigs.values()) {
        scene.remove(g.group);
        disposeObject3D(g.group);
      }
      ghostRigs.clear();
      for (const p of projectileMeshes.values()) scene.remove(p);
      for (const e of explosionMeshes.values()) scene.remove(e);
      scene.remove(playerRig.group);
      disposeObject3D(playerRig.group);

      roadGeo.dispose();
      roadMat.dispose();
      desertGeo.dispose();
      desertMat.dispose();
      bulletGeo.dispose();
      bulletMat.dispose();
      grenadeGeo.dispose();
      grenadeMat.dispose();
      expCoreGeo.dispose();
      expCoreMat.dispose();
      expShellGeo.dispose();
      expShellMat.dispose();

      textures.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [stateRef, ghostsRef]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#2E1410]">
      {/* Beloved HD Pixel-Art Canyon Sunset & Mountain Panorama Horizon */}
      <div
        className="pointer-events-none absolute top-0 left-0 right-0 z-0 overflow-hidden"
        style={{ height: '47%' }}
      >
        <img
          src={GENERATED_ASSETS.throttleJackPixelSky}
          alt="Pixel Canyon Sunset Horizon"
          className="h-full w-full object-cover object-bottom"
          style={{ imageRendering: 'pixelated' }}
        />
        {/* Seamless Dusk Gradient Blending Mountain Base Into 3D Desert Fog */}
        <div
          className="absolute inset-x-0 bottom-0 h-16"
          style={{
            background:
              'linear-gradient(to bottom, rgba(46,20,16,0) 0%, rgba(46,20,16,0.75) 72%, rgba(46,20,16,1) 100%)',
          }}
        />
      </div>

      {/* Isolated WebGL 3D World Mount */}
      <div ref={mountRef} className="absolute inset-0 z-10 h-full w-full" />

      {/* Lightweight Projected 2D HUD Canvas (Rival Tags, [E] Jack Reticle, Callouts, Mini-Map) */}
      <canvas
        ref={hudCanvasRef}
        className="pointer-events-none absolute inset-0 z-15 h-full w-full"
      />
    </div>
  );
};
