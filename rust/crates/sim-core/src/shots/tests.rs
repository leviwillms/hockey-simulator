use super::*;

#[test]
fn reference_counts_and_rng_words() {
    let mut state = 43733;
    for (mean, count, saved) in [
        (0.0, 0, 3189378936),
        (3.45, 0, 22765762),
        (29.0, 28, 112041418),
        (44.0, 40, 2476070734),
        (10000.0, 149, 4087478526),
    ] {
        assert_eq!(poisson_count(&mut state, mean, f64::exp), count);
        assert_eq!(state, saved);
    }
}

#[test]
fn playoff_danger_and_strict_outcomes() {
    for (roll, normal, tighter) in [
        (0.43, 0.99, 0.51), (0.455, 0.99, 0.99),
        (0.78, 1.95, 0.99), (0.815, 1.95, 1.95),
    ] {
        assert_eq!(danger(roll, false), normal);
        assert_eq!(danger(roll, true), tighter);
    }
    assert_eq!(outcome(0.10, 0.10, false), Outcome::Save);
    assert_eq!(outcome(0.09, 0.10, false), Outcome::Goal);
    assert_eq!(outcome(0.91, 0.10, true), Outcome::Miss);
    assert_eq!(outcome(0.90, 0.10, true), Outcome::Goal);
}

#[test]
fn goalie_strengths_and_opportunity_limits() {
    let mut goalie = Goalie([80.0; 13]);
    goalie.0[3] = 99.0;
    goalie.0[4] = 55.0;
    assert!(goalie.chance_factor(0.51, 0.214, false, f64::exp) < 1.0);
    assert!(goalie.chance_factor(0.51, 0.215, false, f64::exp) > 1.0);
    let mut side = Attack { home: true, calibrated: false, offense_delta: 0.0, defense_delta: 0.0 };
    assert_eq!(side.shot_mean(80.0, 1.0, None, 0.0, 0.0, 1.0, f64::exp), 44.0);
    side.calibrated = true;
    assert_eq!(side.shot_mean(80.0, 1.0, None, 0.0, 0.0, 1.0, f64::exp), 58.0);
    assert_eq!(side.quality(0.0, 0.0, 0.0, 0.0, 1.0, f64::exp), 1.0);
}

#[test]
fn defended_conversion_bounds_and_special_teams() {
    let mut shot = Attempt {
        pro: true, power_play: false, short_handed: false, three_on_three: false, push: false,
        base: 0.1, power_play_quality: 1.0, penalty_kill_quality: 1.0, unit_gap: 0.0,
        chemistry: 1.1, finishing: 1.0, league_finishing: 1.0, quality: 1.0, creator: 0.0,
        matchup: 1.0, goalie_form: 1.0, danger: 0.99, goalie_factor: 1.0, possession: 1.0,
    };
    assert_eq!(shot.probability(f64::exp), 0.1 * 1.1 * 0.99 * 0.94);
    shot.power_play = true;
    assert_eq!(shot.probability(f64::exp), 0.1 * 0.99 * 1.18);
    shot.base = 1.0;
    assert_eq!(shot.probability(f64::exp), 0.48);
    shot.base = 0.0;
    assert_eq!(shot.probability(f64::exp), 0.007);
    assert_eq!(shootout_home_chance(false, 100.0, 10.0), 0.70);
}
