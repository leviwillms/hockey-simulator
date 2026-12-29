//! The saved RNG word is the complete state of the Phase 3P generator.

/// Mirrors the bit pattern of JS shifts, including its unsigned right shift.
/// The zero fallback applies after the draw, never at load time.
pub fn next_word(mut word: u32) -> u32 {
    word ^= word << 13;
    word ^= word >> 17;
    word ^= word << 5;
    if word == 0 {
        123_456_789
    } else {
        word
    }
}

/// Convert a newly drawn word to the half-open interval [0, 1).
pub fn unit(word: u32) -> f64 {
    f64::from(word) / 4_294_967_296.0
}

#[test]
fn seed_and_resume() {
    assert_eq!(next_word(0), 123_456_789);
    assert_eq!(next_word(1), 270_369);
    assert_eq!(next_word(270_369), 67_634_689);
    assert!(unit(u32::MAX) < 1.0);
}
