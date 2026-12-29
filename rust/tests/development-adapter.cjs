'use strict';

// This module runs only in the disposable candidate engine. The order of
// fields mirrors sim-wasm/src/development.rs. Each call is synchronous.
module.exports = function bindDevelopment(rust, host) {
  const { ensureOnIceAttributes, developmentContext, GOALIE_KEYS, DEVELOPMENT_ATTRS, DEVELOPMENT_VERSION } = host;
  if (DEVELOPMENT_VERSION !== 2 || GOALIE_KEYS.length !== 13 || DEVELOPMENT_ATTRS.length !== 7) {
    throw new Error('Review Rust development bindings for this engine version');
  }
  const archetypes = ['Early', 'Steady', 'Late', 'Underachiever'];
  const stages = ['Developing', 'Refining', 'Prime', 'Declining', 'Late-career decline'];
  const skaterKeys = [...DEVELOPMENT_ATTRS, 'faceoffs'];
  const role = p => p.pos === 'G' ? 2 : p.pos === 'D' ? 1 : 0;
  const address = rust.development_buffer();

  function record(s, p) {
    const r = new Float64Array(rust.memory.buffer, address, 73);
    r.fill(0);
    r.set([s.seed >>> 0, s.year >>> 0, Number(String(p.id).replace(/^p/, '')) >>> 0,
      role(p), p.age, p.ovr, p.pot, p.populationIntake === DEVELOPMENT_VERSION, !!p.transcendent]);
    return r;
  }

  function ensureDevelopment(s, p) {
    if (p.development?.modelVersion === DEVELOPMENT_VERSION) return p.development;
    const r = record(s, p);
    const legacy = !!p.development;
    if (legacy) r[9] = archetypes.indexOf(p.development.archetype);
    rust.development_init(Number(legacy));
    // Preserve existing object identity, property order and save-only fields.
    const d = p.development ??= {
      archetype: archetypes[r[9]], peakAge: r[10], maturityAge: r[11], declineAge: r[12],
      ceiling: r[13], rate: r[14], longevity: r[15], initialProjection: p.pot,
      peakOvr: r[16], establishedAt: r[17] || null, atCeiling: r[18], injuryDays: r[19],
      attrResidual: {}, ovrResidual: r[20], lastChange: null
    };
    d.modelVersion = DEVELOPMENT_VERSION;
    d.adaptability = r[21];
    d.breakoutProne = !!r[22];
    d.breakoutUsed = !!d.breakoutUsed;
    d.momentum = 0;
    d.ageSensitivity = r[23];
    d.inactiveYears = 0;
    return d;
  }

  function developmentStage(p) {
    const d = p.development;
    return stages[rust.development_stage(role(p), p.age, d?.peakAge ?? 0,
      d?.declineAge ?? 0, Number(d?.establishedAt != null))];
  }

  function advanceDevelopment(s, p, context = developmentContext(s)) {
    ensureOnIceAttributes(s, p);
    const d = ensureDevelopment(s, p);
    const r = record(s, p);
    r.set([archetypes.indexOf(d.archetype), d.peakAge, d.maturityAge, d.declineAge,
      d.ceiling, d.rate, d.longevity, d.peakOvr, d.establishedAt ?? 0, d.atCeiling,
      d.injuryDays, d.ovrResidual, d.adaptability, d.breakoutProne, d.ageSensitivity,
      d.breakoutUsed, d.momentum, d.inactiveYears || 0], 9);

    const t = s.teams[p.team], st = p.stats || {};
    const group = t && context[t.league + '|' + ['F', 'D', 'G'][role(p)]];
    r.set([p.work || 65, p.morale, p.trust, !!t, t ? s.leagues[t.league].games : 0,
      t?.coach ?? 0, t?.facilities ?? 0, st.gp || 0, st.toi || 0, st.pts || 0,
      st.sa || 0, st.ga || 0, (st.fow || 0) + (st.fol || 0)], 27);
    if (group) r.set([group.ratings, group.n, group.pts, group.toi, group.sa, group.ga], 40);

    const keys = p.pos === 'G' ? GOALIE_KEYS : skaterKeys;
    const attrs = p.pos === 'G' ? p.goalieAttrs : p.attrs;
    keys.forEach((key, i) => {
      r[46 + i] = attrs[key];
      r[59 + i] = d.attrResidual[key] || 0;
    });
    rust.development_advance();
    p.age = r[4];
    p.ovr = r[5];
    d.ceiling = r[13];
    d.peakOvr = r[16];
    d.establishedAt = r[17] || null;
    d.atCeiling = r[18];
    d.injuryDays = r[19];
    d.ovrResidual = r[20];
    d.breakoutUsed = !!r[24];
    d.momentum = r[25];
    d.inactiveYears = r[26];
    keys.forEach((key, i) => {
      attrs[key] = r[46 + i];
      d.attrResidual[key] = r[59 + i];
    });
    d.lastChange = r[72];
    return d.lastChange;
  }

  return { ensureDevelopment, developmentStage, advanceDevelopment };
};
