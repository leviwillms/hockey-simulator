'use strict';
const assert = require('node:assert/strict');

function primitives(js, port) {
  for (const seed of [0, 1, 43733, 0x80000000, 0xffffffff]) {
    const a = {rng: seed}, b = {...a};
    for (const mean of [0, 0.01, 1, 3.45, 15, 29.5, 44, 58, 10000]) {
      assert.equal(port.poissonCount(b, mean), js.poissonCount(a, mean));
      assert.equal(b.rng, a.rng);
    }
  }
  const state = {seed: 42, year: 2036};
  const goalieAttrs = Object.fromEntries(Object.keys(js.GOALIE_ATTRIBUTES).map((k, i) => [k, 50 + i * 4]));
  const p = {id: 'p321', ovr: 78, age: 32, goalieAttrs, morale: 68, fatigue: 31,
    scoringProfile: {age: 27, gsaPerShot: 0.016}};
  for (const g of [null, p, {...p, goalieAttrs: null}, {...p, age: 40, transcendent: true, ovr: 96}]) {
    assert.equal(port.goalieSkill(g), js.goalieSkill(g));
    const side = {g, goalie: js.goalieSkill(g)};
    for (const pro of [true, false]) {
      const args = [state, side, {goalie: 81.5}, pro, 45];
      assert.equal(port.goalieMultiplier(...args), js.goalieMultiplier(...args));
    }
    for (const roll of [0, 0.2149, 0.215, 0.43, 0.455, 0.60, 0.78, 0.815, 0.999]) {
      for (const tighter of [false, true]) {
        const danger = js.shotDanger(roll, tighter);
        assert.equal(port.shotDanger(roll, tighter), danger);
        for (const [pp, three] of [[false,false], [true,false], [false,true]]) {
          const args = [g, danger, roll, pp, three];
          assert.equal(port.goalieChanceFactor(...args), js.goalieChanceFactor(...args));
        }
      }
    }
  }
}

module.exports = function compareShots(js, port) {
  primitives(js, port);
  const a = js.newGame(8124, 'PRO-SJS'), b = structuredClone(a);
  const left = js.rsMap(a), right = port.rsMap(b);
  const coverage = new Set();
  let attempts = 0;
  const count = 120;
  for (let i = 0; i < count; i++) {
    const league = ['PRO','PRO','PRO','DEV','OHL','INT'][i % 6];
    const playoff = i % 6 === 2;
    const teams = a.leagues[league === 'INT' ? 'COL' : league].teams;
    const home = teams[i % teams.length], away = teams[(i + 1) % teams.length];
    // Use a separate pair of generated college teams for international rules.
    const rules = league === 'INT' ? {
      ot: 300, continuous: false, calibration: {shotBase: 31, conversion: 0.115},
      matchups: [{shotMultiplier: 1.22, chanceMultiplier: 1.07},
        {shotMultiplier: 0.84, chanceMultiplier: 0.96}]
    } : null;
    if (rules) {
      for (const world of [a,b]) {
        for (const id of [home,away]) world.teams[id].league = 'INT';
      }
    }
    const fixture = {id: 'shot-' + i, home, away, day: i + 1, league, playoffManaged: playoff};
    const expected = [], actual = [];
    const reference = js.recordGame(a, {...fixture}, left, playoff, rules, expected);
    const candidate = port.recordGame(b, {...fixture}, right, playoff, rules, actual);
    const label = 'seed 8124 game ' + i + ' ' + league;
    assert.equal(actual.length, expected.length, label);
    for (let j = 0; j < expected.length; j++) {
      assert.deepStrictEqual(actual[j], expected[j], label + ' event ' + j);
      if (!j) continue;
      const event = expected[j];
      assert.ok(Number.isFinite(event.probability));
      attempts++;
      for (const key of ['pp','short','push','three','empty']) {
        if (event[key]) coverage.add(key);
      }
      if (event.empty) coverage.add(event.goal ? 'empty goal' : 'empty miss');
    }
    if (reference.shootout) coverage.add('shootout');
    if (playoff && reference.ot) coverage.add('playoff OT');
    assert.deepStrictEqual(candidate, reference, label);
    assert.equal(b.rng, a.rng, label);
  }
  for (const key of ['pp','short','push','three','empty goal','empty miss','shootout','playoff OT']) {
    assert.ok(coverage.has(key), 'Missing coverage for ' + key);
  }
  assert.ok(JSON.stringify(b) === JSON.stringify(a), 'Franchise state after shot fixtures');
  console.log('PASS ' + attempts + ' shot attempts across ' + count +
    ' games with identical probabilities, timelines, goalie stats, RNG and final state');
};
