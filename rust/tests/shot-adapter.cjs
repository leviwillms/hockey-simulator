'use strict';

// Modify only the disposable engine copies. Fail on missing or ambiguous hooks.
const assert = require('node:assert/strict');

function line(source, prefix, replacement) {
  const lines = source.split('\n');
  const found = lines.filter(item => item.trimStart().startsWith(prefix));
  assert.equal(found.length, 1, 'Check shot hook ' + prefix);
  return source.replace(found[0], () => replacement);
}

function bindShots(source, replaceBlock) {
  source = line(source, 'function poissonCount(', `
function poissonCount(s, mean) {
  const packed = rust.poisson_count(s.rng, mean);
  s.rng = Number(packed & 0xffffffffn);
  return Number(packed >> 32n);
}`);
  source = line(source, 'function goalieSkill(', `
function goalieSkill(p) {
  if (!p) return 65;
  return rust.goalie_response(0, 0, 0, ...GOALIE_KEYS.map(k => p.goalieAttrs?.[k] ?? p.ovr));
}`);
  source = replaceBlock(source, 'goalieMultiplier', 'recordGame', `
function goalieMultiplier(s, side, context, pro = false, day = 0) {
  const p = side.g, profile = p?.scoringProfile;
  const roll = pro && p ? mix(s.seed ^ Math.imul(s.year * 397 + day, 0x5c293d), p.id) : 0;
  return rust.goalie_multiplier(side.goalie - context.goalie, profile ? p.age - profile.age : 0,
    profile?.gsaPerShot || 0, legendImpact(s, p), p ? formNoise(s, p.id, 0xb411) : 0,
    pro && !!p, p?.fatigue || 0, p?.morale, p?.goalieAttrs?.consistency ?? p?.ovr, roll);
}
function goalieChanceFactor(p, danger, roll, pp, three) {
  if (!p?.goalieAttrs) return 1;
  return rust.goalie_response(danger, roll, pp || three, ...GOALIE_KEYS.map(k => p.goalieAttrs[k]));
}
function shotDanger(roll, tighter) { return rust.shot_danger(roll, tighter); }
`);
  source = line(source, 'shotMeans[i]=clamp(', `
  const matchup = calibrated && rules.matchups[i];
  const handling = pro && opp.g ? (opp.g.goalieAttrs?.puckHandling ?? opp.g.ovr) : NaN;
  shotMeans[i] = rust.shot_mean(i === 0, !!calibrated, off, def, base, tempo, handling,
    side.paceForm, pro ? side.coaching.pace - opp.coaching.suppress : 0,
    matchup ? matchup.shotMultiplier : 1);`);
  source = line(source, 'quality[i]=Math.exp(', `
  quality[i] = rust.shot_quality(i === 0, !!calibrated, off, def, side.teamForm, opp.defForm,
    pro ? side.coaching.quality - opp.coaching.deny : 0, noise(s),
    matchup ? matchup.chanceMultiplier : 1);`);
  source = line(source, 'ppChance[i]=clamp(', `
  ppChance[i] = rust.power_play_chance(specialQuality(side, 'PP') - specialQuality(opp, 'PK'));`);
  source = line(source, 'let shooter=weighted(s,on,', `
  const system = pro && pp && side.special.pp.id;
  const scheme = system === 'umbrella' ? 1 : system === 'netfront' ? 2 : 0;
  const shooter = weighted(s, on, p => rust.shooter_weight(scheme, side.rates[p.id].volume,
    p.attrs.shooting, p.attrs.physical, p.ovr));
  const rate = side.rates[shooter.id], b = lines[i][shooter.id];`);
  source = line(source, 'let creatorBoost=', `
  const units = pro && pp;
  const probability = empty ? 0.91 : rust.shot_probability(pro, pp, short, three, !!opts.push, base,
    units ? side.special.pp.quality : 1, units ? opp.special.pk.quality : 1,
    units ? specialQuality(side, 'PP') - specialQuality(opp, 'PK') : 0,
    side.chemistry?.byPlayer[shooter.id]?.modifier || 1,
    rate.finish, context.finish, quality[i], Math.max(...on.map(p => legendImpact(s, p))),
    match ? match.factor[1-i] : 1, gm[1-i], danger,
    pro ? goalieChanceFactor(opp.g, danger, dangerRoll, pp, three) : 1, opts.possession || 1);`);
  source = line(source, 'let goal=empty?', `
  const outcome = rust.shot_outcome(random(s), probability, empty);
  const goal = outcome === 1;`);
  source = line(source, 'if(empty&&!goal)return false;', '  if (outcome === -1) return false;');
  return line(source, 'let homeWin=shootout?', `
  const homeWin = shootout ? random(s) < rust.shootout_home_chance(!!calibrated,
    hs.attack - as.attack, hs.goalie - as.goalie) : score[0] > score[1];
`);
}

function instrument(code, useRust, replaceOnce, replaceBlock) {
  if (useRust) code = bindShots(code, replaceBlock);
  code = replaceOnce(code, 'function recordGame(s,g,rs,playoff=false,rules=null){',
    'function recordGame(s,g,rs,playoff=false,rules=null,trace=null){');
  const skip = useRust ? 'if (outcome === -1) return false;' : 'if(empty&&!goal)return false;';
  code = replaceOnce(code, skip, `
  trace?.push({i, time, shooter: shooter.id, pp, short, three, push: !!opts.push,
    empty, dangerRoll, danger, probability: empty ? 0.91 : probability, goal, rng: s.rng});
  ${skip}`);
  const declaration = 'function shot(i,time,opts={}){';
  code = replaceOnce(code, declaration, `
 if (trace) trace.push({shotMeans, quality, ppChance, gm});
 ${declaration}`);
  return replaceOnce(code, 'return {scouting:Scouting,',
    'return {scouting:Scouting,shotDanger,poissonCount,goalieChanceFactor,goalieMultiplier,recordGame,rsMap,');
}

module.exports = instrument;
