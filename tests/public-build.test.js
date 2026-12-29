'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
require('../build.js');
const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), x => x[1]);
assert.equal(scripts.length, 2);
const sandbox = {};
sandbox.window = sandbox;
vm.runInNewContext(scripts[0], sandbox);
new vm.Script(scripts[1]);
const { Engine: engine, RINK_DATA: data } = sandbox;
assert.deepEqual(Object.keys(data).sort(), ['headshots', 'logos', 'names', 'scoring', 'wjcCalibration']);
assert.equal(Object.keys(data.headshots).length + Object.keys(data.logos).length, 0);
assert(!data.scoring.profiles && !data.scoring.goalies);
const world = engine.newGame(119, 'PRO-SJS', 'Test GM', data);
assert.equal(world.leagues.PRO.teams.length, 32);
assert.equal(world.nameDataVersion, 1);
assert.deepEqual(JSON.parse(JSON.stringify(data.names)), require('../data/seeds/names-v1.json'));
const native = require('../src/engine').newGame(119, 'PRO-SJS', 'Test GM', data);
assert.equal(native.rng, world.rng);
// Captured before the v1 lists moved out of engine.js.
assert.deepEqual(Object.values(native.players).slice(0, 6).map(p => p.name),
  ['Lukas Callahan', 'Liam Vaughn', 'Linus Morrison', 'Logan Gagnon', 'William Roy', 'Emil Salo']);
assert.deepEqual(Object.values(native.staffPool).slice(0, 4).map(p => p.name),
  ['Soren Girard', 'Warren Bergman', 'Yann Nash', 'Nolan Irving']);
for (const p of Object.values(native.players)) assert.equal(world.players[p.id].name, p.name);
for (const c of Object.values(native.staffPool)) assert.equal(world.staffPool[c.id].name, c.name);
assert.equal(engine.advance(world, 2), 2);
assert(engine.validate(JSON.parse(JSON.stringify(world))));
console.log('PASS generated-player browser bundle, engine boot and save round trip');

const legacy = JSON.parse(JSON.stringify(world));
delete legacy.nameDataVersion;
const assigned = Object.values(legacy.players)[0];
assigned.name = 'Previously Assigned';
const rng = legacy.rng;
assert.ok(engine.validate(legacy));
engine.migrateGame(legacy, data);
assert.equal(legacy.nameDataVersion, 1);
assert.equal(legacy.players[assigned.id].name, 'Previously Assigned');
assert.equal(legacy.rng, rng);
const unsupported = {...legacy, nameDataVersion: 999};
assert.equal(engine.validate(unsupported), false);
assert.throws(() => engine.migrateGame(unsupported), /name data version/);
console.log('PASS v1 player and staff names, browser/Node parity and legacy save compatibility');
