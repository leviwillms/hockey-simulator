//! Phase 3P shot generation and conversion. Keep the order of binary64
//! operations identical to the reference engine. The host supplies exponential
//! math so the WASM comparison can use the same implementation as JavaScript.
use crate::rng::{next_word, unit};

pub type Exp = fn(f64) -> f64;

/// One draw even for a mean of zero. Preserve the original 150-draw guard.
pub fn poisson_count(state: &mut u32, mean: f64, exp: Exp) -> u32 {
    let limit = exp(-mean);
    let mut product = 1.0;
    for count in 0..150 {
        *state = next_word(*state);
        product *= unit(*state);
        if product <= limit {
            return count;
        }
    }
    149
}

pub struct Attack {
    pub home: bool,
    pub calibrated: bool,
    pub offense_delta: f64,
    pub defense_delta: f64,
}

impl Attack {
    fn advantage(&self, amount: f64) -> f64 {
        if self.calibrated {
            0.0
        } else if self.home {
            amount
        } else {
            -amount
        }
    }

    pub fn shot_mean(&self, base: f64, tempo: f64, handling: Option<f64>,
                     pace: f64, coaching: f64, multiplier: f64, exp: Exp) -> f64 {
        let goalie = handling.map_or(0.0, |v| ((80.0 - v) * 0.0009).clamp(-0.025, 0.025));
        let log = goalie + 0.027 * self.offense_delta - 0.020 * self.defense_delta
            + 0.070 * pace + coaching + self.advantage(0.022);
        let mean = base * tempo * exp(log) * multiplier;
        if self.calibrated { mean.clamp(10.0, 58.0) } else { mean.clamp(15.0, 44.0) }
    }

    pub fn quality(&self, team_form: f64, opposing_form: f64, coaching: f64,
                   noise: f64, multiplier: f64, exp: Exp) -> f64 {
        let log = 0.015 * self.offense_delta - 0.014 * self.defense_delta
            + 0.026 * team_form - 0.021 * opposing_form + coaching
            + self.advantage(0.016) + noise * 0.045;
        exp(log) * multiplier
    }
}

pub fn power_play_chance(unit_gap: f64) -> f64 {
    (0.17 + unit_gap * 0.0035).clamp(0.11, 0.24)
}

pub enum ShootingSystem {
    Standard,
    Umbrella,
    NetFront,
}

pub fn shooter_weight(system: ShootingSystem, volume: f64, shooting: f64,
                      physical: f64, overall: f64, exp: Exp) -> f64 {
    volume * match system {
        ShootingSystem::Standard => 1.0,
        ShootingSystem::Umbrella => exp((shooting - overall) * 0.035),
        ShootingSystem::NetFront => exp((physical - overall) * 0.025),
    }
}

pub fn danger(roll: f64, tighter: bool) -> f64 {
    let (routine, medium) = if tighter { (0.455, 0.815) } else { (0.43, 0.78) };
    if roll < routine {
        0.51
    } else if roll < medium {
        0.99
    } else {
        1.95
    }
}

/// A sampled goalie performance for this fixture. Form and daily rolls
/// are seeded independently of the shared game RNG.
pub struct GoalieForm {
    pub rating_gap: f64,
    pub profile_age_delta: f64,
    pub saved_per_shot: f64,
    pub legend: f64,
    pub season_form: f64,
    pub professional: Option<Workload>,
}

pub struct Workload {
    pub fatigue: f64,
    pub morale: f64,
    pub consistency: f64,
    pub daily_roll: f64,
}

impl GoalieForm {
    pub fn multiplier(&self, exp: Exp) -> f64 {
        let fade = (1.0 - self.profile_age_delta.max(0.0) * 0.11).clamp(0.0, 1.0);
        let (fatigue, volatility, daily) = match &self.professional {
            Some(w) => {
                let fatigue = (w.fatigue - 12.0).max(0.0) * 0.0035 - (w.morale - 70.0) * 0.0006;
                let volatility = (1.0 + (80.0 - w.consistency) * 0.025).clamp(0.55, 1.65);
                (fatigue, volatility, (w.daily_roll - 0.5) * 0.09 * volatility)
            }
            None => (0.0, 1.0, 0.0),
        };
        exp(daily - 0.016 * self.rating_gap - self.saved_per_shot * 4.4 * fade
            - 0.19 * self.legend + self.season_form * 0.057 * volatility + fatigue)
    }
}

/// Order follows Phase 3P GOALIE_KEYS, shared with the development model.
pub struct Goalie(pub [f64; 13]);

impl Goalie {
    pub fn rating(&self) -> f64 {
        self.0.iter().zip(crate::GOALIE_WEIGHTS).fold(0.0, |total, (grade, weight)| total + grade * weight)
    }

    pub fn chance_factor(&self, danger: f64, roll: f64, open_ice: bool, exp: Exp) -> f64 {
        let [reflexes, positioning, tracking, glove, blocker, five_hole, lateral, rebound,
             _, composure, _, _, recovery] = self.0;
        let mut skill = if danger < 0.75 {
            0.45 * positioning + 0.30 * tracking + 0.25 * if roll < 0.215 { glove } else { blocker }
        } else if danger < 1.4 {
            0.35 * reflexes + 0.25 * tracking + 0.20 * positioning
                + 0.20 * if roll < 0.60 { glove } else { blocker }
        } else {
            0.28 * lateral + 0.24 * reflexes + 0.18 * recovery + 0.15 * rebound + 0.15 * five_hole
        };
        if open_ice {
            skill = 0.80 * skill + 0.20 * (0.55 * lateral + 0.45 * composure);
        }
        exp(((self.rating() - skill) * 0.013).clamp(-0.18, 0.18))
    }
}

pub struct Attempt {
    pub pro: bool,
    pub power_play: bool,
    pub short_handed: bool,
    pub three_on_three: bool,
    pub push: bool,
    pub base: f64,
    pub power_play_quality: f64,
    pub penalty_kill_quality: f64,
    pub unit_gap: f64,
    pub chemistry: f64,
    pub finishing: f64,
    pub league_finishing: f64,
    pub quality: f64,
    pub creator: f64,
    pub matchup: f64,
    pub goalie_form: f64,
    pub danger: f64,
    pub goalie_factor: f64,
    pub possession: f64,
}

impl Attempt {
    /// Conversion probability for a defended net.
    pub fn probability(&self, exp: Exp) -> f64 {
        let special = if self.pro && self.power_play {
            self.power_play_quality * self.penalty_kill_quality
                * exp((self.unit_gap * 0.009).clamp(-0.20, 0.20))
        } else if self.short_handed {
            0.78
        } else {
            1.0
        };
        let strength = match (self.power_play, self.pro) {
            (true, true) => 1.18,
            (true, false) => 1.30,
            _ => 0.94,
        };
        let three = if self.three_on_three { 1.52 } else { 1.0 };
        let push = if self.push { 1.18 } else { 1.0 };
        let goalie = if self.pro { self.goalie_factor * self.possession } else { 1.0 };
        let creator = 1.0 + 0.04 * self.creator.max(0.0);
        let chemistry = if self.pro && !self.power_play && !self.three_on_three {
            self.chemistry
        } else {
            1.0
        };
        (self.base * special * chemistry * (self.finishing / self.league_finishing)
            * self.quality * creator * self.matchup * self.goalie_form * self.danger
            * goalie * strength * three * push).clamp(0.007, 0.48)
    }
}

#[derive(Debug, PartialEq, Eq)]
pub enum Outcome {
    Miss,
    Save,
    Goal,
}

pub fn outcome(roll: f64, probability: f64, empty: bool) -> Outcome {
    let threshold = if empty { 0.91 } else { probability };
    if roll < threshold {
        Outcome::Goal
    } else if empty {
        Outcome::Miss
    } else {
        Outcome::Save
    }
}

pub fn shootout_home_chance(calibrated: bool, attack_gap: f64, goalie_gap: f64) -> f64 {
    let home = if calibrated { 0.5 } else { 0.52 };
    (home + attack_gap * 0.011 + goalie_gap * 0.006).clamp(0.30, 0.70)
}

#[cfg(test)]
mod tests;
