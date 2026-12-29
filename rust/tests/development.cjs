'use strict';

const assert = require('node:assert/strict');

function compareTransition(js, port, a, b, p, q, left, right) {
  const label = 'seed=' + a.seed + ' year=' + a.year + ' player=' + p.id;
  const before = a.rng;
  assert.equal(port.advanceDevelopment(b, q, right), js.advanceDevelopment(a, p, left), label);
  assert.equal(a.rng, before, label);
  assert.equal(b.rng, before, label);
  assert.equal(port.developmentStage(q), js.developmentStage(p), label);
  assert.deepStrictEqual(q, p, label);
}

function compareWorld(js, port, a, b) {
  // Freeze the original cohort, just as prepareOffseason does. Individual
  // updates must never influence a later player's peer comparison.
  const left = js.developmentContext(a), right = port.developmentContext(b);
  assert.deepStrictEqual(right, left);
  let count = 0;
  for (const p of Object.values(a.players)) {
    if (p.retired) continue;
    compareTransition(js, port, a, b, p, b.players[p.id], left, right);
    count++;
  }
  assert.ok(count > 2000);
  assert.ok(JSON.stringify(a) === JSON.stringify(b), 'Serialized world after annual player updates');
  console.log('PASS annual development of ' + count + ' active players in the day-14 world');
}

function sample(i) {
  const pos = ['C', 'D', 'G', 'LW', 'RW'][i % 5];
  const ovr = 54 + i % 29;
  const attrs = Object.fromEntries(['skating', 'shooting', 'passing', 'defense', 'physical', 'iq',
    'discipline'].map((key, k) => [key, ovr + k - 3]));
  return {
    id: 'p' + (i + 1), pos, age: 16 + i % 6, ovr, pot: i % 7 === 0 ? 99 : 83 + i % 15,
    populationIntake: i % 2 === 0 ? 2 : 1, transcendent: i % 71 === 0,
    team: 'club', work: 65 + i % 33, trust: 82, morale: 90, attrs, stats: {}
  };
}

function compareCareers(js, port) {
  const archetypes = new Set(), stages = new Set();
  let breakouts = 0, transitions = 0;
  for (const seed of [0, 42, 0xffffffff]) {
    const a = {seed, year: 2026, rng: 235017, teams: {club: {league: 'L', coach: 87, facilities: 91}},
      leagues: {L: {games: 84}}};
    const b = structuredClone(a);
    const totals = {ratings: 7500, n: 100, pts: 3000, toi: 110000, sa: 50000, ga: 4800};
    const peers = {'L|F': totals, 'L|D': totals, 'L|G': totals};
    for (let i = 0; i < 160; i++) {
      let p = sample(i), q = structuredClone(p);
      assert.equal(port.developmentStage(q), js.developmentStage(p));
      assert.deepStrictEqual(port.ensureDevelopment(b, q), js.ensureDevelopment(a, p));
      archetypes.add(p.development.archetype);
      if (i % 10 === 0) {
        // Upgrade a stored archetype differing from the freshly seeded one.
        for (const player of [p, q]) {
          Object.assign(player.development, {
            modelVersion: 1, archetype: 'Late', breakoutUsed: true, momentum: -0.5, inactiveYears: 3
          });
          delete player.development.adaptability;
        }
        assert.deepStrictEqual(port.ensureDevelopment(b, q), js.ensureDevelopment(a, p));
      }
      for (let y = 0; y < 30; y++) {
        a.year = b.year = 2026 + y;
        const sampleSize = [0, 149, 150, 1600, 1600, 1600, 1600][(y + i) % 7];
        const stats = {gp: 68, pts: 100, toi: sampleSize, sa: sampleSize,
          ga: Math.floor(sampleSize * 0.07), fow: 370, fol: 330};
        for (const player of [p, q]) {
          player.team = i % 8 === 0 && y < 14 ? null : 'club';
          player.stats = {...stats};
          player.development.injuryDays = y % 9 === 0 ? [0, 80, 81, 180][i % 4] : 0;
        }
        const used = p.development.breakoutUsed;
        compareTransition(js, port, a, b, p, q, peers, peers);
        if (!used && p.development.breakoutUsed) breakouts++;
        stages.add(js.developmentStage(p));
        transitions++;
        if (y === 12) {
          // Resume both sides independently, including all fractional progress.
          p = JSON.parse(JSON.stringify(p));
          q = JSON.parse(JSON.stringify(q));
        }
      }
    }
  }
  assert.equal(archetypes.size, 4);
  assert.equal(stages.size, 5);
  assert.ok(breakouts > 0, 'Must exercise a successful breakout');
  console.log('PASS ' + transitions + ' annual transitions across 480 careers, ' + breakouts +
    ' breakouts, all archetypes and stages, legacy migration and save/resume');
}

module.exports = { compareWorld, compareCareers };
