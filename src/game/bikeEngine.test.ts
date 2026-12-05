import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIKE_TIERS,
  canHijackRival,
  createInitialBikeRace,
  getRoadCurveAt,
  getRoadHillAt,
  performBikeHijack,
  performGrenadeThrow,
  performGunFire,
  performPlayerStrike,
  stepBikeRace,
  type BikeInput,
} from './bikeEngine';

const IDLE_INPUT: BikeInput = {
  accelerate: false,
  brake: false,
  left: false,
  right: false,
  nitro: false,
  strikeLeft: false,
  strikeRight: false,
  strikeAuto: false,
  fireGun: false,
  throwGrenade: false,
  hijack: false,
};

test('race starts on starter Royal Bullet 350 with 5 distinct bike classes and survives without input', () => {
  const state = createInitialBikeRace('Rider-A', 'medium', () => 0.4);
  state.phase = 'playing';

  assert.equal(state.player.bikeId, 'royal-bullet');
  assert.equal(Object.keys(BIKE_TIERS).length, 5);
  assert.ok(BIKE_TIERS['apex-phantom'].topSpeedMph > BIKE_TIERS['viper-gt'].topSpeedMph);
  assert.ok(BIKE_TIERS['viper-gt'].topSpeedMph > BIKE_TIERS['royal-bullet'].topSpeedMph);
  assert.ok(state.scenery.length > 200);
  assert.ok(Math.abs(getRoadCurveAt(250)) <= 1);
  assert.ok(Math.abs(getRoadHillAt(250)) <= 1);

  for (let i = 0; i < 60; i++) {
    stepBikeRace(state, IDLE_INPUT, 0.05);
  }

  assert.equal(state.phase, 'playing');
  assert.ok(state.player.distance > 120);
  assert.ok(state.player.armor > 0);
});

test('hockey stick wide reach staggers rival and hijacking upgrades Royal Bullet to Viper ZX-1000 with volatile nitro surge', () => {
  const state = createInitialBikeRace('Rider-B', 'medium', () => 0.5);
  state.phase = 'playing';

  const target = state.rivals[2]; // Vex on Viper ZX-1000 (Tier 4 Racing Bike)
  assert.equal(target.bikeId, 'viper-gt');
  target.distance = state.player.distance + 4;
  target.x = state.player.x + 0.54;

  state.player.weapon = 'hockey';
  const hit1 = performPlayerStrike(state, 'right');
  assert.ok(hit1);
  assert.equal(target.state, 'staggered');

  target.x = state.player.x + 0.25;
  assert.equal(canHijackRival(state.player, target), true);

  const stolenFrom = performBikeHijack(state);
  assert.equal(stolenFrom?.id, target.id);
  assert.equal(state.player.bikeId, 'viper-gt');
  assert.equal(target.bikeId, 'royal-bullet');
  assert.equal(state.player.hijacks, 1);
  assert.ok(state.player.postJackBoostTimer > 2.0, 'Jacked volatile nitro boost should trigger after hijack');
  assert.ok(state.player.stolenBikes.includes('viper-gt'));
});

test('outlaw shotgun and arcing molotov grenade damage and stagger rivals ahead', () => {
  const state = createInitialBikeRace('Gunner', 'medium', () => 0.5);
  state.phase = 'playing';

  const target = state.rivals[0];
  target.distance = state.player.distance + 45;
  target.x = state.player.x;
  const startArmor = target.armor;

  assert.equal(performGunFire(state), true);
  for (let i = 0; i < 15; i++) {
    stepBikeRace(state, IDLE_INPUT, 0.04);
  }
  assert.ok(target.armor < startArmor);

  // Test grenade throw arcing & exploding
  const beforeGrenades = state.player.grenades;
  state.player.attackCooldown = 0;
  assert.equal(performGrenadeThrow(state), true);
  assert.equal(state.player.grenades, beforeGrenades - 1);
  for (let i = 0; i < 30; i++) {
    stepBikeRace(state, IDLE_INPUT, 0.05);
  }
  assert.equal(state.projectiles.length, 0);
});

test('crossing finishDistance transitions cleanly to gameover with valid placement', () => {
  const state = createInitialBikeRace('Finisher', 'easy', () => 0.3);
  state.phase = 'playing';
  state.player.distance = state.finishDistance - 5;
  state.player.speedMph = 160;

  stepBikeRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05);
  stepBikeRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05);

  assert.equal(state.phase, 'gameover');
  assert.ok(state.placement >= 1 && state.placement <= 6);
});
