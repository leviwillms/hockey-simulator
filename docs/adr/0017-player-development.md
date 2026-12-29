# ADR-0017 — Port annual player development against a frozen season snapshot

**Status:** Accepted on 2026-12-29 as the next module under [ADR-0016](0016-modular-rust-port.md)

## Context

An offseason updates thousands of players. Phase 3P takes one snapshot of league and position totals before aging anyone. Recalculating those totals after each update would make growth depend on player order. Even a difference in a hidden fraction can change a rating seasons later.

## Decision

Use the existing version 2 model as the specification. The host aggregates peers once, resolves teams, supplies season statistics and initializes missing on-ice attributes. Rust generates profiles and traits, calculates career stages and advances one player using those fixed inputs. It returns the rating change and updates age, grades, residuals and development state. The host retains the original scouting projection, save metadata and any unrelated fields.

Keep the existing seed, player ID and year mixing with 32-bit wrapping arithmetic. Development consumes zero draws from the franchise RNG. Preserve binary64 operation order, JavaScript tie rounding and the order of skater and goalie attributes. A legacy profile keeps its original archetype, ceiling and used-breakout flag when new traits are derived.

## Alternatives considered

Rebuilding a league in Rust would tie this port to unfinished roster and offseason systems. Comparing rounded overall ratings alone could hide divergent skill grades and fractional progress.

## Consequences

The reference game, save format and calibration stay unchanged. The synchronous WebAssembly scratch record is limited to differential tests. A production switch still requires the performance and compatibility checks in ADR-0016. Retirement, prospect generation and contract processing remain independent of this module.

## Verification

Use a fixed 24-season native reference and compare complete player objects after each annual update in 30-season careers. Exercise injuries, inactivity, late breakouts, goalie attributes, legacy upgrades and reloads. Compare serialized worlds after applying the development pass to every active player in a generated league. Run the original development and talent intake tests unchanged against the WebAssembly candidate.

[Decision register](README.md) · [Rust verification](../../rust/README.md)
