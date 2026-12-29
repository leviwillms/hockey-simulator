//! Phase 3P rules. Keep host services and platform bindings outside this crate.
#![forbid(unsafe_code)]

pub mod cap;
pub mod development;
pub mod faceoff;
pub mod rng;
pub mod shots;

// Phase 3P GOALIE_KEYS order, common to game ratings and annual development.
const GOALIE_WEIGHTS: [f64; 13] = [
    0.15, 0.15, 0.12, 0.075, 0.075, 0.065, 0.11, 0.08, 0.025, 0.055, 0.035, 0.025, 0.035,
];
