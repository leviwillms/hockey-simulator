//! Test-only bridge paired with rust/tests/development-adapter.cjs.
//! Each WASM instance has one synchronous, fixed-size scratch record. No
//! pointers into player objects or persistent simulation state cross the ABI.
use sim_core::development::{
    advance, stage, Archetype, Grades, Peers, Player, Profile, Role, Season, Stage, Stats, Team, Traits,
};
use std::cell::Cell;

// 0..9 identity, 9..27 profile, 27..46 season, 46..59 grades,
// 59..72 fractional grade changes, 72 overall change.
type Record = [f64; 73];
thread_local! {
    static RECORD: Cell<Record> = const { Cell::new([0.0; 73]) };
}

#[no_mangle]
pub extern "C" fn development_buffer() -> *mut f64 {
    RECORD.with(|record| record.as_ptr().cast())
}

fn flag(value: bool) -> f64 {
    if value { 1.0 } else { 0.0 }
}

fn role(code: u32) -> Role {
    match code {
        1 => Role::Defense,
        2 => Role::Goalie,
        _ => Role::Forward,
    }
}

fn archetype(code: f64) -> Archetype {
    match code as u32 {
        0 => Archetype::Early,
        2 => Archetype::Late,
        3 => Archetype::Underachiever,
        _ => Archetype::Steady,
    }
}

fn player(r: &Record) -> Player {
    Player {
        id: r[2] as u32,
        role: role(r[3] as u32),
        age: r[4] as i32,
        overall: r[5],
        potential: r[6],
        new_intake: r[7] != 0.0,
        transcendent: r[8] != 0.0,
    }
}

fn profile(r: &Record) -> Profile {
    Profile {
        archetype: archetype(r[9]),
        peak: r[10] as i32,
        maturity: r[11] as i32,
        decline: r[12] as i32,
        ceiling: r[13],
        rate: r[14],
        longevity: r[15],
        peak_overall: r[16],
        established_at: (r[17] != 0.0).then_some(r[17] as i32),
        at_ceiling: r[18] as i32,
        injury_days: r[19],
        overall_residual: r[20],
        traits: Traits {
            adaptability: r[21],
            breakout_prone: r[22] != 0.0,
            age_sensitivity: r[23],
        },
        breakout_used: r[24] != 0.0,
        momentum: r[25],
        inactive_years: r[26] as i32,
    }
}

fn write_traits(r: &mut Record, t: Traits) {
    r[21] = t.adaptability;
    r[22] = flag(t.breakout_prone);
    r[23] = t.age_sensitivity;
}

fn write_profile(r: &mut Record, d: Profile) {
    r[9] = match d.archetype {
        Archetype::Early => 0.0,
        Archetype::Steady => 1.0,
        Archetype::Late => 2.0,
        Archetype::Underachiever => 3.0,
    };
    r[10] = f64::from(d.peak);
    r[11] = f64::from(d.maturity);
    r[12] = f64::from(d.decline);
    r[13] = d.ceiling;
    r[14] = d.rate;
    r[15] = d.longevity;
    r[16] = d.peak_overall;
    r[17] = f64::from(d.established_at.unwrap_or(0));
    r[18] = f64::from(d.at_ceiling);
    r[19] = d.injury_days;
    r[20] = d.overall_residual;
    write_traits(r, d.traits);
    r[24] = flag(d.breakout_used);
    r[25] = d.momentum;
    r[26] = f64::from(d.inactive_years);
}

fn season(r: &Record) -> Season {
    Season {
        seed: r[0] as u32,
        year: r[1] as u32,
        work: r[27],
        morale: r[28],
        trust: r[29],
        team: (r[30] != 0.0).then_some(Team {
            games: r[31], coach: r[32], facilities: r[33],
        }),
        stats: Stats {
            games: r[34], minutes: r[35], points: r[36],
            shots_against: r[37], goals_against: r[38], draws: r[39],
        },
        peers: (r[41] > 0.0).then_some(Peers {
            ratings: r[40],
            count: r[41],
            totals: Stats {
                points: r[42], minutes: r[43], shots_against: r[44],
                goals_against: r[45], ..Stats::default()
            },
        }),
    }
}

#[no_mangle]
pub extern "C" fn development_init(legacy: u32) {
    RECORD.with(|buffer| {
        let mut r = buffer.get();
        let seed = r[0] as u32;
        let p = player(&r);
        if legacy == 0 {
            write_profile(&mut r, Profile::new(seed, &p));
        } else {
            let traits = Traits::new(seed, p.id, archetype(r[9]));
            write_traits(&mut r, traits);
        }
        buffer.set(r);
    });
}

#[no_mangle]
pub extern "C" fn development_advance() {
    RECORD.with(|buffer| {
        let mut r = buffer.get();
        let mut p = player(&r);
        let mut d = profile(&r);
        let mut grades = Grades {
            values: r[46..59].try_into().unwrap(),
            residuals: r[59..72].try_into().unwrap(),
        };
        let change = advance(&mut p, &mut d, &mut grades, &season(&r));
        r[4] = f64::from(p.age);
        r[5] = p.overall;
        write_profile(&mut r, d);
        r[46..59].copy_from_slice(&grades.values);
        r[59..72].copy_from_slice(&grades.residuals);
        r[72] = change;
        buffer.set(r);
    });
}

#[no_mangle]
pub extern "C" fn development_stage(pos: u32, age: i32, peak: i32, decline: i32, established: u32) -> u32 {
    let peak = (peak != 0).then_some(peak);
    let decline = (decline != 0).then_some(decline);
    match stage(role(pos), age, peak, decline, established != 0) {
        Stage::Developing => 0,
        Stage::Refining => 1,
        Stage::Prime => 2,
        Stage::Declining => 3,
        Stage::LateDecline => 4,
    }
}
