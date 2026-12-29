use super::*;

fn prospect() -> Player {
    Player {
        id: 1001,
        role: Role::Forward,
        age: 18,
        overall: 65.0,
        potential: 91.0,
        new_intake: false,
        transcendent: false,
    }
}

fn season() -> Season {
    Season {
        seed: 42,
        year: 2026,
        work: 85.0,
        morale: 85.0,
        trust: 85.0,
        team: Some(Team { games: 60.0, coach: 90.0, facilities: 90.0 }),
        stats: Stats { games: 60.0, minutes: 1000.0, points: 55.0, ..Stats::default() },
        peers: None,
    }
}

fn grades() -> Grades {
    Grades { values: [65.0; 13], residuals: [0.0; 13] }
}

#[test]
fn ties_match_javascript() {
    assert_eq!(round(-2.5), -2.0);
    assert_eq!(round(0.49999999999999994), 0.0);
    assert_eq!(round(70.5), 71.0);
}

#[test]
fn phase_3p_career() {
    // tests/development.test.js player p1001 with an explicit faceoff grade of 65.
    let mut player = prospect();
    let mut season = season();
    let mut d = Profile::new(season.seed, &player);
    let mut skills = grades();
    assert_eq!(d.archetype, Archetype::Steady);
    assert_eq!((d.peak, d.maturity, d.decline), (24, 24, 28));
    assert_eq!(d.ceiling, 90.0);
    assert_eq!(advance(&mut player, &mut d, &mut skills, &season), 6.0);
    assert_eq!(d.overall_residual, 0.0799999999999983);
    assert_eq!(&skills.values[..8], &[73., 72., 72., 69., 69., 69., 70., 68.]);
    for year in 2027..2050 {
        season.year = year;
        advance(&mut player, &mut d, &mut skills, &season);
    }
    assert_eq!((player.age, player.overall, d.peak_overall), (42, 46.0, 82.0));
    assert_eq!(d.established_at, Some(24));
    assert_eq!(d.overall_residual, -0.38000000000000256);
    assert_eq!(&skills.values[..8], &[35., 44., 50., 52., 35., 59., 50., 54.]);
    assert_eq!(skills.residuals[0], 0.0);
    assert_eq!(player.potential, 91.0);
}

#[test]
fn inactive_goalie_returns_after_injury() {
    let mut p = Player { age: 34, role: Role::Goalie, ..prospect() };
    let mut d = Profile::new(42, &p);
    let mut skills = grades();
    let mut s = season();
    s.team = None;
    d.injury_days = 160.0;
    for year in 2026..2029 {
        s.year = year;
        advance(&mut p, &mut d, &mut skills, &s);
    }
    assert_eq!(d.injury_days, 0.0);
    assert_eq!(d.inactive_years, 3);
    assert!(skills.values[12] < 65.0);
    assert_eq!(d.established_at, Some(34));
    advance(&mut p, &mut d, &mut skills, &Season { year: 2029, ..season() });
    assert_eq!(d.inactive_years, 0);
}

#[test]
fn breakout_is_limited_to_one_per_career() {
    let mut p = Player { age: 21, ..prospect() };
    let mut d = Profile::new(42, &p);
    d.traits.breakout_prone = true;
    d.maturity = 30;
    let mut s = season();
    let mut skills = grades();
    advance(&mut p, &mut d, &mut skills, &s);
    assert!(d.breakout_used);
    let ceiling = d.ceiling;
    assert_eq!(ceiling, 93.0);
    s.year += 1;
    advance(&mut p, &mut d, &mut skills, &s);
    assert_eq!(d.ceiling, ceiling);
}
