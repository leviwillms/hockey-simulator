//! Salary amounts in millions. The caller resolves the applicable contract year.

pub fn league_minimum(year: i32) -> f64 {
    match year {
        ..=2025 => 0.775,
        2026 => 0.85,
        2027 => 0.90,
        2028 => 0.95,
        _ => 1.0,
    }
}

pub fn buried_limit(year: i32) -> f64 {
    league_minimum(year) + 0.375
}

/// The caller sums retention fractions in the original ledger order.
pub fn owner_hit(hit: f64, retained: f64) -> f64 {
    (hit * (1.0 - retained)).max(0.0)
}

#[test]
fn contract_boundaries() {
    assert_eq!(league_minimum(2025), 0.775);
    assert_eq!(league_minimum(2026), 0.85);
    assert_eq!(buried_limit(2040), 1.375);
    assert_eq!(owner_hit(8.0, 0.375), 5.0);
    assert_eq!(owner_hit(8.0, 1.25), 0.0);
}
