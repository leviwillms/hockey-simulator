# Phase 3P rule port

[ADR-0016](../docs/adr/0016-modular-rust-port.md) keeps the JavaScript engine as the playable reference. Run these commands at the repository root with stable Rust, rustup and Node.js 22 or newer.

```sh
cargo test --manifest-path rust/Cargo.toml --workspace --locked
rustup target add wasm32-unknown-unknown
cargo build --manifest-path rust/Cargo.toml --locked -p sim-wasm --release --target wasm32-unknown-unknown
node rust/tests/parity.cjs
```

| Module | Rust owns | JavaScript still owns |
| --- | --- | --- |
| [rng](crates/sim-core/src/rng.rs) | xorshift32 transition, zero fallback and conversion to a unit draw | Draw order and saved state |
| [faceoff](crates/sim-core/src/faceoff.rs) | Position defaults, explicit ratings and bounded win probability | Selecting skaters and applying the result |
| [cap](crates/sim-core/src/cap.rs) | Minimum salary, buried limit and owner's remaining cap hit | Contract year, retention ledger and roster eligibility |
| [development](crates/sim-core/src/development/mod.rs) | Profiles, traits, stages and annual skater and goalie progression | Frozen peer totals, on-ice attribute migration, saves, retirement and offseason sequencing |
| [shots](crates/sim-core/src/shots.rs) | Shot counts, attempt weights, danger, goalie response, scoring and shootout odds | Rosters, calibration inputs, player selection, event ordering and stat updates |

[sim-wasm](crates/sim-wasm/src/lib.rs) exposes test bindings for verification. The [comparison harness](tests/parity.cjs) replaces only the ported rules in a temporary engine copy. It checks exact values, the RNG stream and full serialized worlds for a seeded two-week run. It then runs the original finance, goalie/faceoff, development, talent intake, playoff calibration, matchup and special teams suites unchanged against that copy. The source tree and playable build stay untouched.

For a new module, add native tests, expose the smallest binding needed for comparison, extend the harness with explicit boundary cases and run the relevant original scenarios. Keep fixtures free of private rosters and personal saves. Run `npm test` separately for the JavaScript reference.

## Annual development

[ADR-0017](../docs/adr/0017-player-development.md) defines the module boundary. The [career comparisons](tests/development.cjs) exercise every active player after 14 days of play and 480 separate 30-season trajectories. A mismatch identifies the seed, year and player. The 30-season cases isolate development with controlled season inputs. They do not simulate 30 complete league schedules.

The [test adapter](tests/development-adapter.cjs) and [Rust bridge](crates/sim-wasm/src/development.rs) share a synchronous 73-value scratch record for one player. The bridge reuses that memory on every call. Keep these two layouts in sync. The Rust domain crate uses typed inputs and has no dependency on this test format.

## Shots and goaltending

[ADR-0018](../docs/adr/0018-shot-resolution.md) keeps the existing game scheduler in JavaScript. The [shot adapter](tests/shot-adapter.cjs) substitutes Rust calculations in the temporary engine and adds the same trace points to both copies. The [comparison](tests/shots.cjs) checks the two teams’ expected volume, quality and goalie multipliers, then every attempt, box score, timeline and saved RNG word across 120 fixtures. International scenarios use generated teams with controlled calibration inputs.

The WebAssembly harness imports `math.exp` from the reference runtime. Native tests use `f64::exp`. Run separate end-to-end numeric checks on each native target before enabling this module in a shipped game.
