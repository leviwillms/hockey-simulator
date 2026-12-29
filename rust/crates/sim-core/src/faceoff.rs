//! Faceoff ratings and draw probabilities, independent of lineup selection.

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Position {
    Goalie,
    Center,
    Defense,
    Other,
}

pub fn rating(position: Position, skill: Option<f64>) -> f64 {
    match position {
        Position::Goalie => 0.0,
        Position::Center => skill.unwrap_or(78.0),
        Position::Defense => skill.unwrap_or(43.0),
        Position::Other => skill.unwrap_or(61.0),
    }
}

pub fn win_probability(a: f64, b: f64) -> f64 {
    (0.5 + (a - b) * 0.0045).clamp(0.24, 0.76)
}

#[test]
fn defaults_and_bounds() {
    assert_eq!(rating(Position::Goalie, Some(99.0)), 0.0);
    assert_eq!(rating(Position::Center, Some(0.0)), 0.0);
    assert_eq!(rating(Position::Center, None), 78.0);
    assert_eq!(win_probability(90.0, 90.0), 0.5);
    assert_eq!(win_probability(99.0, 0.0), 0.76);
    assert_eq!(win_probability(0.0, 99.0), 0.24);
}
