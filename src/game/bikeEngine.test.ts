import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIKE_TIERS,
  canHijackRival,
  createInitialBikeRace,
  performBikeHijack,
  performPlayerStrike,
  stepBikeRace,
  type BikeInput,
} from './bikeEngine';

const idleInput: BikeInput = {
  accelerate: false,
  brake: false,
  left: false,
  right: false,
  nitro: false,
  strikeLeft: false,
  strikeRight: false,
  strikeAuto: false,
  hijack: false,
};

const fixedRng = () => 0.35;

test('race starts on starter Street Rat bike and survives opening seconds without input', () => {
  const race = createInitialBikeRace('Rider-1', 'medium', fixedRng);
  race.phase = 'playing';

  for (let i = 0; i < 60; i++) {
    stepBikeRace(race, idleInput, 0.05);
  }

  assert.equal(race.phase, 'playing');
  assert.ok(race.player.distance > 40, 'Player auto-cruises forward safely');
  assert.ok(race.player.armor > 0);
});

test('striking a nearby rival damages armor, staggers them, and unlocks mid-race bike hijacking', () => {
  const race = createInitialBikeRace('JackHero', 'medium', fixedRng);
  race.phase = 'playing';

  const rival = race.rivals.find((r) => r.bikeId === 'viper-gt')!;
  rival.distance = race.player.distance + 4;
  rival.x = race.player.x + 0.25;
  rival.armor = rival.maxArmor;

  // Full armor rival is not immediately hijackable until staggered or weakened
  assert.equal(canHijackRival(race.player, rival), false);

  const hit = performPlayerStrike(race, 'right');
  assert.ok(hit);
  assert.equal(hit.id, rival.id);
  assert.equal(rival.state, 'staggered');
  assert.ok(rival.armor < rival.maxArmor);

  // Now rival is staggered and in range -> HIJACK unlocked!
  assert.equal(canHijackRival(race.player, rival), true);

  const stolen = performBikeHijack(race);
  assert.ok(stolen);
  assert.equal(race.player.bikeId, 'viper-gt', 'Player stole rival Viper GT-R mid-race!');
  assert.equal(race.player.hijacks, 1);
  assert.equal(rival.state, 'wrecked');
  assert.equal(rival.bikeId, 'street-rat', 'Rival knocked down to starter bike');
  assert.equal(race.player.maxArmor, BIKE_TIERS['viper-gt'].maxArmor);
});

test('crossing finishDistance transitions cleanly to gameover with valid placement', () => {
  const race = createInitialBikeRace('CanyonKing', 'easy', fixedRng);
  race.phase = 'playing';
  race.player.distance = race.finishDistance - 5;
  race.player.speedMph = 160;
  for (const r of race.rivals) {
    r.distance = race.finishDistance - 180;
  }

  stepBikeRace(race, { ...idleInput, accelerate: true }, 0.05);
  stepBikeRace(race, { ...idleInput, accelerate: true }, 0.05);

  assert.equal(race.phase, 'gameover');
  assert.equal(race.placement, 1);
  assert.ok(race.events.some((e) => e.type === 'finish'));
});
