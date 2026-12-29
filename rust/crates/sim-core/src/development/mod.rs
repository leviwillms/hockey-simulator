//! Phase 3P player development, version 2. No draws from the world's RNG.
//! Numeric inputs are finite save values. Preserve JS expression order for
//! fractions that survive across seasons.
mod annual;
pub use annual::{advance, Grades, Peers, Season, Stats, Team};

#[cfg(test)]
mod tests;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Role {
    Forward,
    Defense,
    Goalie,
}

impl Role {
    fn peak(self) -> i32 {
        match self {
            Self::Forward => 26,
            Self::Defense => 28,
            Self::Goalie => 29,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Archetype {
    Early,
    Steady,
    Late,
    Underachiever,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Stage {
    Developing,
    Refining,
    Prime,
    Declining,
    LateDecline,
}

pub fn stage(role: Role, age: i32, peak: Option<i32>, decline: Option<i32>, established: bool) -> Stage {
    let peak = peak.unwrap_or(role.peak());
    let decline = decline.unwrap_or(role.peak() + 4);
    if age >= decline + 4 {
        Stage::LateDecline
    } else if age >= decline {
        Stage::Declining
    } else if age >= peak - 1 || established {
        Stage::Prime
    } else if age >= peak - 4 {
        Stage::Refining
    } else {
        Stage::Developing
    }
}

#[derive(Clone, Copy, Debug)]
pub struct Player {
    pub id: u32,
    pub role: Role,
    pub age: i32,
    pub overall: f64,
    pub potential: f64,
    pub new_intake: bool,
    pub transcendent: bool,
}

#[derive(Clone, Copy, Debug)]
pub struct Traits {
    pub adaptability: f64,
    pub breakout_prone: bool,
    pub age_sensitivity: f64,
}

#[derive(Clone, Copy, Debug)]
pub struct Profile {
    pub archetype: Archetype,
    pub peak: i32,
    pub maturity: i32,
    pub decline: i32,
    pub ceiling: f64,
    pub rate: f64,
    pub longevity: f64,
    pub traits: Traits,
    pub peak_overall: f64,
    pub established_at: Option<i32>,
    pub at_ceiling: i32,
    pub injury_days: f64,
    pub overall_residual: f64,
    pub breakout_used: bool,
    pub momentum: f64,
    pub inactive_years: i32,
}

// JS Math.imul multiplies modulo 2^32. Using unsigned words makes all right
// shifts logical, including for IDs and seeds with the high bit set.
fn mix(mut word: u32) -> f64 {
    word = (word ^ (word >> 16)).wrapping_mul(0x7feb352d);
    word = (word ^ (word >> 15)).wrapping_mul(0x846ca68b);
    crate::rng::unit(word ^ (word >> 16))
}

// Math.round breaks ties toward positive infinity. Adding 0.5 before floor
// can itself round a value just below a tie.
fn round(value: f64) -> f64 {
    let lo = value.floor();
    if value - lo >= 0.5 { lo + 1.0 } else { lo }
}

impl Traits {
    /// Also used for older saves. The saved archetype takes precedence.
    pub fn new(seed: u32, id: u32, archetype: Archetype) -> Self {
        let u = |salt| mix(seed ^ id ^ salt);
        let threshold = if archetype == Archetype::Late { 0.16 } else { 0.045 };
        Self {
            adaptability: 0.85 + u(0x6f229d) * 0.3,
            breakout_prone: u(0x47e6d8) < threshold,
            age_sensitivity: 0.88 + u(0xa317d0) * 0.24,
        }
    }
}

impl Profile {
    pub fn new(seed: u32, player: &Player) -> Self {
        let u = |salt| mix(seed ^ player.id ^ salt);
        let q = u(0x6917ab1);
        let (archetype, shift): (_, i32) = if player.transcendent {
            (Archetype::Steady, 0)
        } else if q < 0.15 {
            (Archetype::Early, -2)
        } else if q < 0.74 {
            (Archetype::Steady, 0)
        } else if q < 0.90 {
            (Archetype::Late, 2)
        } else {
            (Archetype::Underachiever, 0)
        };
        let base = player.role.peak();
        let peak = base + shift + (u(0x51704a) * 5.0).floor() as i32 - 2;
        let maturity = (peak + (u(0x22dac5) * 3.0).floor() as i32).clamp(21, 34);
        let decline = (maturity - 1).max(
            base + 4 + (u(0x195f9c) * 5.0).floor() as i32 - 2 + shift.signum(),
        );
        let penalty = if archetype == Archetype::Underachiever {
            6.0 + (u(0x167adb) * 7.0).floor()
        } else {
            0.0
        };
        let offset = if player.new_intake { 0.57 } else { 0.5 };
        let limit = if player.new_intake && player.potential < 98.0 { 97.0 } else { 99.0 };
        let projection = player.potential + round((u(0x66bb17) - offset) * 6.0) - penalty;
        let ceiling = if player.transcendent {
            99.0
        } else {
            projection.min(limit).max(player.overall)
        };
        Self {
            archetype, peak, maturity, decline, ceiling,
            rate: 0.85 + u(0x452abd) * 0.3,
            longevity: 0.8 + u(0x327990) * 0.5,
            traits: Traits::new(seed, player.id, archetype),
            peak_overall: player.overall,
            established_at: (player.age >= maturity).then_some(player.age),
            at_ceiling: 0,
            injury_days: 0.0,
            overall_residual: 0.0,
            breakout_used: false,
            momentum: 0.0,
            inactive_years: 0,
        }
    }
}
