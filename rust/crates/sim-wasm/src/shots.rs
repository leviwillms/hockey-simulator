//! Verification bindings for the disposable Phase 3P engine.
use sim_core::shots::{self, Attack, Attempt, Goalie, GoalieForm, Outcome, ShootingSystem, Workload};

// Import only the numeric function used by the JS reference. Native libm and
// JS engines can differ by a last bit, which is visible to differential tests.
#[cfg(target_arch = "wasm32")]
#[link(wasm_import_module = "math")]
extern "C" {
    #[link_name = "exp"]
    fn host_exp(value: f64) -> f64;
}

#[cfg(target_arch = "wasm32")]
fn exp(value: f64) -> f64 {
    // SAFETY: The module imports Math.exp with a checked f64 -> f64 signature.
    unsafe { host_exp(value) }
}

#[cfg(not(target_arch = "wasm32"))]
fn exp(value: f64) -> f64 { value.exp() }

#[no_mangle]
pub extern "C" fn poisson_count(mut state: u32, mean: f64) -> u64 {
    let count = shots::poisson_count(&mut state, mean, exp);
    (u64::from(count) << 32) | u64::from(state)
}

fn attack(home: u32, calibrated: u32, offense_delta: f64, defense_delta: f64) -> Attack {
    Attack { home: home != 0, calibrated: calibrated != 0, offense_delta, defense_delta }
}

#[no_mangle]
pub extern "C" fn shot_mean(
    home: u32, calibrated: u32, offense: f64, defense: f64, base: f64, tempo: f64,
    handling: f64, pace: f64, coaching: f64, multiplier: f64,
) -> f64 {
    attack(home, calibrated, offense, defense).shot_mean(
        base, tempo, handling.is_finite().then_some(handling), pace, coaching, multiplier, exp,
    )
}

#[no_mangle]
pub extern "C" fn shot_quality(
    home: u32, calibrated: u32, offense: f64, defense: f64, form: f64, defense_form: f64,
    coaching: f64, noise: f64, multiplier: f64,
) -> f64 {
    attack(home, calibrated, offense, defense).quality(form, defense_form, coaching, noise, multiplier, exp)
}

#[no_mangle]
pub extern "C" fn power_play_chance(gap: f64) -> f64 {
    shots::power_play_chance(gap)
}

#[no_mangle]
pub extern "C" fn shooter_weight(
    policy: u32, volume: f64, shooting: f64, physical: f64, overall: f64,
) -> f64 {
    let system = match policy {
        1 => ShootingSystem::Umbrella,
        2 => ShootingSystem::NetFront,
        _ => ShootingSystem::Standard,
    };
    shots::shooter_weight(system, volume, shooting, physical, overall, exp)
}

#[no_mangle]
pub extern "C" fn shot_danger(roll: f64, tighter: u32) -> f64 {
    shots::danger(roll, tighter != 0)
}

#[no_mangle]
pub extern "C" fn goalie_multiplier(
    rating_gap: f64, profile_age_delta: f64, saved_per_shot: f64, legend: f64,
    season_form: f64, pro: u32, fatigue: f64, morale: f64, consistency: f64, daily_roll: f64,
) -> f64 {
    GoalieForm {
        rating_gap, profile_age_delta, saved_per_shot, legend, season_form,
        professional: (pro != 0).then_some(Workload { fatigue, morale, consistency, daily_roll }),
    }.multiplier(exp)
}

/// A zero danger requests only the composite rating.
#[no_mangle]
pub extern "C" fn goalie_response(
    danger: f64, roll: f64, open_ice: u32,
    reflexes: f64, positioning: f64, tracking: f64, glove: f64, blocker: f64,
    five_hole: f64, lateral: f64, rebound: f64, handling: f64, composure: f64,
    consistency: f64, endurance: f64, recovery: f64,
) -> f64 {
    let goalie = Goalie([reflexes, positioning, tracking, glove, blocker, five_hole,
        lateral, rebound, handling, composure, consistency, endurance, recovery]);
    if danger == 0.0 {
        goalie.rating()
    } else {
        goalie.chance_factor(danger, roll, open_ice != 0, exp)
    }
}

#[no_mangle]
pub extern "C" fn shot_probability(
    pro: u32, pp: u32, short: u32, three: u32, push: u32, base: f64,
    power_play_quality: f64, penalty_kill_quality: f64, unit_gap: f64, chemistry: f64,
    finishing: f64, league_finishing: f64, quality: f64, creator: f64, matchup: f64,
    goalie_form: f64, danger: f64, goalie_factor: f64, possession: f64,
) -> f64 {
    Attempt {
        pro: pro != 0, power_play: pp != 0, short_handed: short != 0,
        three_on_three: three != 0, push: push != 0, base, power_play_quality,
        penalty_kill_quality, unit_gap, chemistry, finishing, league_finishing,
        quality, creator, matchup, goalie_form, danger, goalie_factor, possession,
    }.probability(exp)
}

#[no_mangle]
pub extern "C" fn shot_outcome(roll: f64, probability: f64, empty: u32) -> i32 {
    match shots::outcome(roll, probability, empty != 0) {
        Outcome::Miss => -1,
        Outcome::Save => 0,
        Outcome::Goal => 1,
    }
}

#[no_mangle]
pub extern "C" fn shootout_home_chance(calibrated: u32, attack: f64, goalie: f64) -> f64 {
    shots::shootout_home_chance(calibrated != 0, attack, goalie)
}
