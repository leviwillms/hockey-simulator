use super::{mix, round, Archetype, Player, Profile, Role};

#[derive(Debug, Clone, Copy, Default)]
pub struct Stats {
    pub games: f64,
    pub minutes: f64,
    pub points: f64,
    pub shots_against: f64,
    pub goals_against: f64,
    pub draws: f64,
}

/// Frozen league and position totals before any player ages.
#[derive(Debug, Clone, Copy, Default)]
pub struct Peers {
    pub ratings: f64,
    pub count: f64,
    pub totals: Stats,
}

#[derive(Debug, Clone, Copy)]
pub struct Team {
    pub games: f64,
    pub coach: f64,
    pub facilities: f64,
}

#[derive(Debug, Clone, Copy)]
pub struct Season {
    pub seed: u32,
    pub year: u32,
    pub work: f64,
    pub morale: f64,
    pub trust: f64,
    pub team: Option<Team>,
    pub stats: Stats,
    pub peers: Option<Peers>,
}

/// Skaters use skating, shooting, passing, defense, physical, IQ, discipline
/// and faceoffs. Goalies use all 13 entries in Phase 3P GOALIE_KEYS order.
#[derive(Debug, Clone, Copy)]
pub struct Grades {
    pub values: [f64; 13],
    pub residuals: [f64; 13],
}

impl Grades {
    fn apply(&mut self, index: usize, delta: f64) -> f64 {
        let old = self.values[index];
        let exact = old + delta + self.residuals[index];
        let next = round(exact).clamp(35.0, 99.0);
        self.values[index] = next;
        self.residuals[index] = if next == 35.0 || next == 99.0 { 0.0 } else { exact - next };
        next - old
    }
}

impl Season {
    fn variation(&self, player: &Player, salt: u32) -> f64 {
        let key = self.seed ^ self.year.wrapping_mul(0x45d9f3b) ^ player.id;
        mix(key ^ salt) * 2.0 - 1.0
    }

    fn opportunity(&self, role: Role) -> f64 {
        let games = self.team.map_or(0.0, |t| t.games);
        if games == 0.0 {
            return 0.0;
        }
        let ratio = match role {
            Role::Goalie => self.stats.games / (games * 0.45),
            Role::Defense => self.stats.minutes / (games * 19.0),
            Role::Forward => self.stats.minutes / (games * 14.0),
        };
        ratio.clamp(0.0, 1.0)
    }

    fn environment(&self, age: i32, opportunity: f64) -> f64 {
        let (training, access) = match self.team {
            Some(t) => (0.82 + (t.coach + t.facilities) / 200.0 * 0.22, 0.52 + 0.48 * opportunity),
            None => (0.85, if age <= 21 { 0.60 } else { 0.28 }),
        };
        training * (0.78 + self.work / 100.0 * 0.36)
            * (0.87 + (self.morale + self.trust) / 200.0 * 0.18) * access
    }

    fn relative_performance(&self, player: &Player) -> (f64, f64) {
        let Some(group) = self.peers else { return (0.83, 1.0) };
        let diff = player.overall - group.ratings / group.count;
        let challenge = (1.0 - (diff.abs() - 8.0).max(0.0) * 0.018).clamp(0.68, 1.0);
        let st = self.stats;
        let all = group.totals;
        let mut performance = 1.0;
        if player.role == Role::Goalie && st.shots_against >= 150.0 && all.shots_against > 0.0 {
            let save = 1.0 - st.goals_against / st.shots_against;
            let average = 1.0 - all.goals_against / all.shots_against;
            performance = (1.0 + (save - average) * 0.9).clamp(0.92, 1.08);
        } else if st.minutes >= 150.0 && all.minutes > 0.0 {
            let expected = all.points / all.minutes * (1.0 + diff * 0.035).clamp(0.45, 1.65);
            if expected > 0.0 {
                performance = (1.0 + ((st.points / st.minutes) / expected - 1.0) * 0.09)
                    .clamp(0.88, 1.12);
            }
        }
        (challenge, performance)
    }
}

impl Profile {
    fn age_rate(&self, age: i32) -> f64 {
        let mut rate = if age < self.peak - 4 {
            0.25
        } else if age < self.peak - 1 {
            0.16
        } else if age <= self.maturity {
            0.095
        } else {
            0.035
        };
        rate *= match self.archetype {
            Archetype::Early => if age <= 22 { 1.23 } else { 0.75 },
            Archetype::Late => if age <= 22 { 0.65 } else { 1.27 },
            Archetype::Underachiever => 0.76,
            Archetype::Steady => 1.0,
        };
        if self.established_at.is_some() { rate *= 0.35; }
        rate
    }

    fn growth(&mut self, player: &Player, season: &Season) -> f64 {
        let age = player.age;
        let opportunity = season.opportunity(player.role);
        let environment = season.environment(age, opportunity);
        let (challenge, performance) = season.relative_performance(player);
        let injury = (1.0 - self.injury_days / 240.0).clamp(0.60, 1.0);
        self.momentum = (self.momentum * 0.60 + (performance - 1.0) * 4.0
            + (opportunity - 0.55) * 0.35).clamp(-1.0, 1.0);

        if self.traits.breakout_prone && !self.breakout_used && !player.transcendent
            && age >= 22 && age <= self.maturity + 1 && self.established_at.is_none()
            && opportunity >= 0.65 && injury >= 0.82 && self.momentum > 0.14
            && season.variation(player, 0x3e7f19) > 0.30
        {
            let limit = if player.potential >= 98.0 { 99.0 } else { 97.0 };
            let extra = ((season.variation(player, 0x4187e2) + 1.0) * 1.5).floor();
            self.ceiling = (self.ceiling + 2.0 + extra)
                .clamp(player.overall, player.overall.max(self.ceiling).max(limit));
            self.breakout_used = true;
        }
        self.inactive_years = if season.team.is_none() && age >= 24 {
            self.inactive_years + 1
        } else {
            0
        };
        let gap = (self.ceiling - player.overall).max(0.0);
        let mut growth = gap * self.age_rate(age) * self.rate * environment * challenge
            * performance * injury * self.traits.adaptability
            * (1.0 + 0.12 * season.variation(player, 0x723dab));
        if player.new_intake && player.potential >= 98.0 && age <= self.maturity {
            growth *= 1.42;
        }
        if player.transcendent && age <= self.maturity {
            growth *= 1.12;
        }
        growth
    }

    fn loss(&self, player: &Player, offset: i32) -> f64 {
        let years = player.age - (self.decline + offset);
        let mut loss = if years >= 0 {
            (0.32 + 0.30 * f64::from(years) + 0.14 * f64::from((years - 3).max(0)))
                * self.traits.age_sensitivity / self.longevity
        } else {
            0.0
        };
        if player.transcendent { loss *= 0.85; }
        if self.inactive_years >= 2 && player.age >= 26 {
            loss += (0.18 * f64::from(self.inactive_years - 1)).min(0.50);
        }
        if player.age >= self.decline && self.injury_days > 80.0 {
            loss += ((self.injury_days - 80.0) / 240.0).min(0.45);
        }
        loss
    }
}

fn factor(role: Role, age: i32, index: usize) -> f64 {
    if role == Role::Goalie {
        return match index {
            0 | 3..=6 | 11 | 12 => if age <= 24 { 1.22 } else { 0.83 },
            _ => if age <= 23 { 0.70 } else { 1.18 },
        };
    }
    match index {
        0 => if age <= 22 { 1.32 } else { 0.75 },
        1 => if age <= 25 { 1.14 } else { 0.89 },
        2 => if age <= 25 { 1.13 } else { 0.94 },
        3 => if age < 21 { 0.73 } else { 1.19 },
        4 => if age <= 19 { 0.75 } else if age <= 26 { 1.30 } else { 0.82 },
        5 => if age < 21 { 0.68 } else { 1.25 },
        6 => if age < 21 { 0.78 } else { 1.12 },
        _ => unreachable!(),
    }
}

/// Apply one offseason to a single player. Return the change in overall rating.
pub fn advance(player: &mut Player, d: &mut Profile, grades: &mut Grades, season: &Season) -> f64 {
    player.age += 1;
    let age = player.age;
    let growth = d.growth(player, season);
    let weights: &[f64] = match player.role {
        Role::Goalie => &[0.15, 0.15, 0.12, 0.075, 0.075, 0.065, 0.11, 0.08, 0.025, 0.055, 0.035, 0.025, 0.035],
        Role::Defense => &[0.17, 0.09, 0.14, 0.25, 0.12, 0.18, 0.05],
        Role::Forward => &[0.21, 0.23, 0.17, 0.12, 0.09, 0.14, 0.04],
    };
    let offsets: &[i32] = match player.role {
        Role::Goalie => &[-2, 3, 2, -1, -1, 0, -2, 1, 2, 3, 3, -2, -2],
        _ => &[-2, 0, 1, 2, -1, 3, 2],
    };
    let mut change = 0.0;
    for (i, weight) in weights.iter().enumerate() {
        let noise = season.variation(player, 0x379610 + i as u32 * 11239);
        let delta = growth * factor(player.role, age, i) - d.loss(player, offsets[i]) + noise * 0.48;
        change += grades.apply(i, delta) * weight;
    }
    if player.role != Role::Goalie {
        // Faceoff practice improves technique independently of overall rating.
        let practice = (season.stats.draws / 600.0).clamp(0.0, 1.0);
        let training = if age < d.maturity { growth * 0.52 } else { 0.0 };
        let bonus = if age < 32 { practice * 0.20 } else { 0.0 };
        let delta = training + bonus - f64::from((age - (d.decline + 2)).max(0)) * 0.23
            + season.variation(player, 0x8aa97d) * 0.29;
        grades.apply(7, delta);
    }

    let previous = player.overall;
    let exact = previous + change + d.overall_residual;
    let upper = previous.max(d.ceiling);
    player.overall = round(exact).min(upper).max(40.0);
    d.overall_residual = if player.overall == 40.0 || player.overall == upper {
        0.0
    } else {
        exact - player.overall
    };
    d.peak_overall = d.peak_overall.max(player.overall);
    d.injury_days = 0.0;
    d.at_ceiling = if age >= 20 && d.ceiling - player.overall <= 1.0 { d.at_ceiling + 1 } else { 0 };
    if d.established_at.is_none() && (age >= d.maturity || d.at_ceiling >= 2) {
        d.established_at = Some(age);
    }
    player.overall - previous
}
