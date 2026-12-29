# ADR-0018 — Port shot generation and conversion before changing game orchestration

**Status:** Accepted on 2026-12-29 under [ADR-0016](0016-modular-rust-port.md)

## Context

Equal final scores can hide changes to shot volume, player usage or save odds. A single extra random draw can change every later event. The existing event queue covers regulation, penalties, overtime, international games and pulled goalies.

## Decision

Port the shot and goalie calculations to the Rust domain crate. These include the team shot mean, Poisson counts, shooter weights, sampled danger, goalie form and shot-specific skill, conversion probability, attempt outcome and shootout win probability. Share the goalie attribute weights with annual development.

Keep the reference scheduler, calibration data, lineup selection, special team deployment, assists, fatigue updates and stat ledgers in JavaScript. The host supplies the original random draws in event order. The Poisson sampler consumes its own variable number of draws and returns the resulting RNG word to the host.

## Alternatives considered

Moving all game state and event scheduling together would make divergences harder to isolate. Comparing only season averages would miss single-event and RNG differences.

## Consequences

Test bindings use the host exponential function to keep JavaScript and WebAssembly comparisons exact. Native math libraries can differ in the final bits. Native end-to-end verification remains a release requirement. Per-shot crossings are confined to testing. The playable game and balance parameters remain unchanged.

## Verification

Check danger thresholds, capped shot counts, conversion limits and empty-net misses in native tests. Compare every defended attempt’s probability, shooter, outcome and RNG word, then timelines and box scores. Require coverage of both overtime formats, shootouts, power plays, shorthanded chances, late pushes and empty-net hits and misses. Run the existing playoff, tactical and special teams suites against the candidate.

[Decision register](README.md) · [Rust verification](../../rust/README.md)
