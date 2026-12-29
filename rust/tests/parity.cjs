'use strict';
// Run against copies so even suites which load engine.js as text exercise Rust.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const wasm = path.resolve(__dirname, '../target/wasm32-unknown-unknown/release/sim_wasm.wasm');
const source = fs.readFileSync(path.join(root, 'src/engine.js'), 'utf8');
const binding = `
const binary = require('node:fs').readFileSync(${JSON.stringify(wasm)});
const rust = new WebAssembly.Instance(new WebAssembly.Module(binary), {math: {exp: Math.exp}}).exports;
function random(s) {
  // The WebAssembly JS API delivers i32 results as signed integers.
  s.rng = rust.next_word(s.rng) >>> 0;
  return rust.unit(s.rng);
}
const faceoffRating = p => rust.rating(
  ['C', 'D', 'G'].includes(p?.pos) ? p.pos.charCodeAt(0) : 0,
  p?.attrs?.faceoffs ?? NaN
);
function faceoffWinProbability(a, b) {
  return rust.win_probability(faceoffRating(a), faceoffRating(b));
}
function leagueMinimum(s, year = contractSeason(s)) { return rust.league_minimum(year); }
function buriedLimit(s, year = contractSeason(s)) { return rust.buried_limit(year); }
function ownerHit(p) { return rust.owner_hit(p.contract.hit, retainedFraction(p)); }
`;

function replaceOnce(text, marker, replacement) {
  assert.equal(text.split(marker).length, 2, 'Expected one engine hook for ' + marker);
  return text.replace(marker, () => replacement);
}

function replaceBlock(text, name, next, replacement) {
  const start = 'function ' + name + '(';
  const end = 'function ' + next + '(';
  assert.equal(text.split(start).length, 2);
  assert.equal(text.split(end).length, 2);
  const from = text.indexOf(start), to = text.indexOf(end);
  assert.ok(from < to);
  return text.slice(0, from) + replacement + '\n' + text.slice(to);
}

function prepare(dir, useRust) {
  fs.cpSync(path.join(root, 'src'), path.join(dir, 'src'), { recursive: true });
  fs.mkdirSync(path.join(dir, "data"));
  fs.mkdirSync(path.join(dir, 'data', 'seeds'));
  for (const file of ['wjc-calibration.json', 'scoring-calibration.json', 'seeds/names-v1.json']) {
    fs.copyFileSync(path.join(root, "data", file), path.join(dir, "data", file));
  }
  let code = replaceOnce(source, 'return {scouting:Scouting,', 'return {scouting:Scouting,random,');
  if (useRust) {
    // Replace each entire, single-line Phase 3P rule. Fail if the source moves.
    for (const name of ['random', 'faceoffWinProbability', 'leagueMinimum', 'buriedLimit', 'ownerHit']) {
      const line = code.split('\n').find(line => line.startsWith('function ' + name + '('));
      assert.ok(line?.endsWith('}'), 'Check engine hook for ' + name);
      code = replaceOnce(code, line, '');
    }
    const rating = code.split('\n').find(line => line.startsWith('const faceoffRating='));
    assert.ok(rating?.endsWith(';'), 'Check faceoffRating hook');
    code = replaceOnce(code, rating, binding);
    const adapter = JSON.stringify(path.join(__dirname, 'development-adapter.cjs'));
    code = replaceBlock(code, 'careerTraits', 'migrateDevelopment', `
      const { ensureDevelopment, advanceDevelopment, developmentStage } = require(${adapter})(rust, {
        ensureOnIceAttributes, developmentContext, GOALIE_KEYS, DEVELOPMENT_ATTRS, DEVELOPMENT_VERSION
      });
    `);
    code = replaceBlock(code, 'developmentStage', 'displayPotential', '');
    code = replaceBlock(code, 'advanceDevelopment', 'generatedPotential', '');
  }
  code = require('./shot-adapter.cjs')(code, useRust, replaceOnce, replaceBlock);
  const file = path.join(dir, 'src/engine.js');
  fs.writeFileSync(file, code);
  return require(file);
}

function compare(js, port) {
  for (const seed of [0, 1, 43733, 0x7fffffff, 0x80000000, 0xffffffff]) {
    const a = { rng: seed }, b = { rng: seed };
    for (let i = 0; i < 10000; i++) {
      assert.equal(port.random(b), js.random(a), 'draw ' + i + ' for seed ' + seed);
      assert.equal(b.rng, a.rng, 'saved RNG word');
    }
  }
  const players = Array.from({length: 100}, (_, faceoffs) => ({pos: 'C', attrs: {faceoffs}}));
  players.push(undefined, {pos:'C'}, {pos:'D'}, {pos:'LW'}, {pos:'G', attrs:{faceoffs:99}});
  for (const a of players) {
    assert.equal(port.faceoffRating(a), js.faceoffRating(a));
    for (const b of players) {
      assert.equal(port.faceoffWinProbability(a, b), js.faceoffWinProbability(a, b),
        JSON.stringify([a, b]));
    }
  }
  for (const year of [2024, 2025, 2026, 2027, 2028, 2029, 2056]) {
    for (const phase of ['regular', 'playoffs', 'draft', 'resign', 'free-agency', 'offseason']) {
      const s = {year, phase};
      for (const name of ['leagueMinimum', 'buriedLimit']) {
        assert.equal(port[name](s), js[name](s));
        assert.equal(port[name](s, year), js[name](s, year));
      }
    }
  }
  for (const hit of [0, 0.775, 1.125, 8, 13.25]) {
    for (const parts of [[], [0.5], [0.1, 0.2], [0.5, 0.5], [0.75, 0.5]]) {
      const player = {contract: {hit, retentions: parts.map(fraction => ({fraction}))}};
      assert.equal(port.ownerHit(player), js.ownerHit(player));
    }
  }
  console.log('PASS 60,000 draws, 11,025 faceoff pairs, contract years and retained salary');
  const a = js.newGame(43733, 'PRO-SJS'), b = port.newGame(43733, 'PRO-SJS');
  for (let day = 0; day <= 14; day++) {
    if (day) {
      assert.equal(js.advance(a, 1), 1);
      assert.equal(port.advance(b, 1), 1);
    }
    assert.equal(b.rng, a.rng, 'RNG on day ' + day);
    assert.ok(JSON.stringify(a) === JSON.stringify(b), 'World divergence on day ' + day);
  }
  console.log('PASS identical serialized worlds at creation and after each of 14 days');
  require('./shots.cjs')(js, port);
  const development = require('./development.cjs');
  development.compareWorld(js, port, a, b);
  development.compareCareers(js, port);
}

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'hockey-parity-'));
try {
  const candidate = path.join(temp, 'candidate');
  compare(prepare(path.join(temp, 'reference'), false), prepare(candidate, true));
  fs.mkdirSync(path.join(candidate, 'tests'));
  for (const suite of ['finance.test.js', 'goalie-faceoff.test.js', 'development.test.js', 'talent-intake.test.js',
    'playoff-calibration.test.js', 'tactical-matchups.test.js', 'staff-special-role.test.js']) {
    const file = path.join('tests', suite);
    fs.copyFileSync(path.join(root, file), path.join(candidate, file));
    execFileSync(process.execPath, [file], { cwd: candidate, stdio: 'inherit' });
  }
} finally {
  fs.rmSync(temp, {recursive: true, force: true});
}
