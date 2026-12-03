import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addPlayerToRoom,
  addSpectatorToRoom,
  calculateWordPullImpulse,
  canStartMatch,
  createInitialRoom,
  ensureSoloBots,
  MAX_PLAYERS_PER_ROOM,
  processKeystroke,
  startMatch,
  stepArenaPhysics,
  switchPlayerTeam,
  triggerSpectatorCheer,
} from './tugEngine';

const fixedRng = () => 0.25;

test('online room enforces max 6 players and auto-balances 3v3 teams', () => {
  const room = createInitialRoom('VF-TEST', 'online', 'turbo');
  for (let i = 1; i <= MAX_PLAYERS_PER_ROOM; i++) {
    const res = addPlayerToRoom(room, `p${i}`, `Player ${i}`, { rng: fixedRng });
    assert.equal(res.ok, true);
  }
  const redCount = room.players.filter((p) => p.team === 'red').length;
  const blueCount = room.players.filter((p) => p.team === 'blue').length;
  assert.equal(redCount, 3);
  assert.equal(blueCount, 3);

  const overflow = addPlayerToRoom(room, 'p7', 'Seventh', { rng: fixedRng });
  assert.equal(overflow.ok, false);
  assert.match(overflow.error ?? '', /max 6 players/i);
});

test('online room requires minimum 2 players across both teams, while solo starts with 1 player + CPU', () => {
  const onlineRoom = createInitialRoom('VF-ONLN', 'online', 'turbo');
  addPlayerToRoom(onlineRoom, 'p1', 'SoloHost', { rng: fixedRng });
  assert.equal(canStartMatch(onlineRoom).ok, false);

  addPlayerToRoom(onlineRoom, 'p2', 'Challenger', { rng: fixedRng });
  assert.equal(canStartMatch(onlineRoom).ok, true);

  const soloRoom = createInitialRoom('VF-SOLO', 'solo', 'chill');
  addPlayerToRoom(soloRoom, 'p1', 'Hero', { rng: fixedRng });
  ensureSoloBots(soloRoom, 1, fixedRng);
  const start = startMatch(soloRoom, 1000, fixedRng);
  assert.equal(start.ok, true);
  assert.equal(soloRoom.phase, 'playing');
  assert.equal(soloRoom.players.length, 2);
});

test('typing correct characters pulls rope toward player team and completing a word triggers pull heave + streak', () => {
  const room = createInitialRoom('VF-TYPE', 'online', 'chill');
  addPlayerToRoom(room, 'p1', 'RedStar', { team: 'red', rng: fixedRng });
  addPlayerToRoom(room, 'p2', 'BlueStar', { team: 'blue', rng: fixedRng });
  startMatch(room, 1000, fixedRng);

  const red = room.players[0];
  red.currentWord = { text: 'pull', isPower: false };
  red.typedIndex = 0;

  for (let i = 0; i < 4; i++) {
    const out = processKeystroke(room, 'p1', 'pull'[i], 1100 + i * 80, fixedRng);
    assert.ok(out);
    assert.equal(out.correct, true);
    if (i === 3) {
      assert.equal(out.wordCompleted, true);
      assert.ok(out.impulseApplied > 8);
    }
  }

  assert.equal(red.wordsCompleted, 1);
  assert.equal(red.streak, 1);
  assert.ok(room.ropeVelocity < 0, 'Red player should pull velocity negative (left)');

  stepArenaPhysics(room, 0.05, 1450, fixedRng);
  assert.ok(room.ropePos < 0, 'Rope should move left toward Crimson Titans');
});

test('power words deliver significantly higher pull impulse than standard words', () => {
  const regular = calculateWordPullImpulse(8, 2, false);
  const power = calculateWordPullImpulse(8, 2, true);
  assert.ok(power > regular * 1.75);
});

test('typo triggers stumble animation state, resets streak, and adds slip penalty', () => {
  const room = createInitialRoom('VF-SLIP', 'online', 'chill');
  addPlayerToRoom(room, 'p1', 'TypoKing', { team: 'red', rng: fixedRng });
  addPlayerToRoom(room, 'p2', 'Rival', { team: 'blue', rng: fixedRng });
  startMatch(room, 1000, fixedRng);

  const red = room.players[0];
  red.currentWord = { text: 'rope', isPower: false };
  red.streak = 4;

  const outcome = processKeystroke(room, 'p1', 'x', 1200, fixedRng);
  assert.ok(outcome);
  assert.equal(outcome.correct, false);
  assert.equal(red.streak, 0);
  assert.equal(red.typos, 1);
  assert.equal(red.characterState, 'stumble');
  assert.ok(room.ropeVelocity > 0, 'Red typo slips velocity slightly toward Blue');
});

test('win threshold reaches gameover cleanly and updates victory/defeat character states', () => {
  const room = createInitialRoom('VF-WIN1', 'online', 'chill');
  addPlayerToRoom(room, 'p1', 'RedChamp', { team: 'red', rng: fixedRng });
  addPlayerToRoom(room, 'p2', 'BlueRival', { team: 'blue', rng: fixedRng });
  startMatch(room, 1000, fixedRng);

  room.ropePos = -98;
  room.ropeVelocity = -35;
  stepArenaPhysics(room, 0.05, 1500, fixedRng);

  assert.equal(room.phase, 'gameover');
  assert.equal(room.winner, 'red');
  assert.equal(room.ropePos, -100);
  assert.equal(room.players[0].characterState, 'victory');
  assert.equal(room.players[1].characterState, 'defeat');
  assert.ok(room.commentary.some((c) => c.event === 'victory'));
});

test('spectators can join unlimited and fire live cheers with funny commentary', () => {
  const room = createInitialRoom('VF-SPEC', 'online', 'chill');
  addPlayerToRoom(room, 'p1', 'Alpha', { team: 'red', rng: fixedRng });
  assert.equal(switchPlayerTeam(room, 'p1'), true);
  assert.equal(room.players[0].team, 'blue');

  addSpectatorToRoom(room, 's1', 'PopcornWatcher');
  assert.equal(room.spectators.length, 1);
  assert.ok(room.commentary.some((c) => c.event === 'spectator_join'));

  const cheered = triggerSpectatorCheer(room, 'PopcornWatcher', 'chaos');
  assert.equal(cheered, true);
  assert.equal(room.recentCheers.length, 1);
  assert.ok(room.commentary.some((c) => c.event === 'spectator_cheer'));
});

test('math problem mode generates valid integer equations across easy/medium/hard and pulls rope on exact answer', () => {
  for (const diff of ['easy', 'medium', 'hard'] as const) {
    const room = createInitialRoom(`VF-M${diff[0].toUpperCase()}`, 'solo', 'chill', 'math', diff);
    addPlayerToRoom(room, 'p1', 'MathWhiz', { team: 'red', rng: fixedRng });
    ensureSoloBots(room, 1, fixedRng);
    startMatch(room, 1000, fixedRng);

    const p = room.players[0];
    assert.ok(p.currentWord.display && p.currentWord.display.includes('='), `Expected equation display for ${diff}`);
    assert.match(p.currentWord.text, /^\d+$/, `Expected positive integer answer for ${diff}`);

    // Non-digit keys are ignored in math mode
    const ignored = processKeystroke(room, 'p1', 'a', 1100, fixedRng);
    assert.equal(ignored, null);

    // Solving exact digits completes problem and pulls left (negative)
    const answer = p.currentWord.text;
    for (let i = 0; i < answer.length; i++) {
      const res = processKeystroke(room, 'p1', answer[i], 1150 + i * 60, fixedRng);
      assert.ok(res);
      assert.equal(res.correct, true);
      if (i === answer.length - 1) {
        assert.equal(res.wordCompleted, true);
      }
    }
    assert.equal(p.wordsCompleted, 1);
    assert.ok(room.ropeVelocity < 0);
  }
});

test('math mode wrong digit triggers math_wrong commentary and stumble penalty', () => {
  const room = createInitialRoom('VF-MWNG', 'online', 'chill', 'math', 'medium');
  addPlayerToRoom(room, 'p1', 'CalcKid', { team: 'red', rng: fixedRng });
  addPlayerToRoom(room, 'p2', 'Rival', { team: 'blue', rng: fixedRng });
  startMatch(room, 1000, fixedRng);

  const p = room.players[0];
  p.currentWord = { display: '7 × 8 =', text: '56', isPower: false };
  p.typedIndex = 0;

  const wrong = processKeystroke(room, 'p1', '9', 1200, fixedRng);
  assert.ok(wrong);
  assert.equal(wrong.correct, false);
  assert.equal(p.characterState, 'stumble');
  assert.equal(wrong.newCommentary?.event, 'math_wrong');
});
