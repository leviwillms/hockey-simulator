//! Bindings for differential tests. The production client still runs JS.
mod development;
mod shots;
use sim_core::{cap, faceoff, faceoff::Position, rng};

#[no_mangle]
pub extern "C" fn next_word(word: u32) -> u32 {
    rng::next_word(word)
}

#[no_mangle]
pub extern "C" fn unit(word: u32) -> f64 {
    rng::unit(word)
}

/// Pass the initial ASCII position code and NaN for an absent skill.
#[no_mangle]
pub extern "C" fn rating(position: u32, skill: f64) -> f64 {
    let pos = match char::from_u32(position) {
        Some('G') => Position::Goalie,
        Some('C') => Position::Center,
        Some('D') => Position::Defense,
        _ => Position::Other,
    };
    faceoff::rating(pos, (!skill.is_nan()).then_some(skill))
}

#[no_mangle]
pub extern "C" fn win_probability(a: f64, b: f64) -> f64 {
    faceoff::win_probability(a, b)
}

#[no_mangle]
pub extern "C" fn league_minimum(year: i32) -> f64 {
    cap::league_minimum(year)
}

#[no_mangle]
pub extern "C" fn buried_limit(year: i32) -> f64 {
    cap::buried_limit(year)
}

#[no_mangle]
pub extern "C" fn owner_hit(hit: f64, retained: f64) -> f64 {
    cap::owner_hit(hit, retained)
}
