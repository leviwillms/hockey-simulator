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

[sim-wasm](crates/sim-wasm/src/lib.rs) exposes scalar functions for verification. The [comparison harness](tests/parity.cjs) replaces only the ported rules in a temporary engine copy. It checks exact values, the RNG stream and full serialized worlds for a seeded two-week run. It then runs the original finance and goalie/faceoff suites unchanged against that copy. The source tree and playable build stay untouched.

For a new module, add native tests, expose the smallest binding needed for comparison, extend the harness with explicit boundary cases and run the relevant original scenarios. Keep fixtures free of private rosters and personal saves. Run `npm test` separately for the JavaScript reference.
