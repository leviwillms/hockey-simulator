# Architecture decision records

The [architecture proposal](../ARCHITECTURE.md) describes the overall design. This register tracks the status and rationale of each decision. **Accepted** describes a project commitment or established behavior. It does not certify that every platform has shipped. **Proposed** marks a choice awaiting review or evidence.

| ID | Decision | Status |
| --- | --- | --- |
| [ADR-0001](0001-record-decisions.md) | Record project decisions in numbered ADRs | Accepted |
| [ADR-0002](0002-offline-browser-play.md) | Keep single-player careers playable offline in a browser | Accepted |
| [ADR-0003](0003-deterministic-simulation.md) | Preserve deterministic simulation across clients | Accepted |
| [ADR-0004](0004-trade-evaluation-cache.md) | Reuse read-only trade calculations within one search | Accepted |
| [ADR-0005](0005-simulation-worker.md) | Give one background session ownership of franchise writes | Proposed |
| [ADR-0006](0006-active-world-and-history.md) | Separate active simulation data from career history | Proposed |
| [ADR-0007](0007-incremental-persistence.md) | Commit incremental checkpoints to local storage | [Superseded by ADR-0015](0015-browser-sqlite.md) |
| [ADR-0008](0008-portable-franchise-saves.md) | Keep franchise transfers independent of platform storage | Accepted |
| [ADR-0009](0009-save-migration.md) | Stage and validate versioned save imports | Proposed |
| [ADR-0010](0010-gamecast-playback.md) | Drive gamecast from elapsed time and a recorded timeline | Proposed |
| [ADR-0011](0011-shared-client.md) | Share screen logic and adapt layouts to the device | Proposed |
| [ADR-0012](0012-distribution.md) | Ship a hosted PWA and evaluate Tauri for installed apps | Proposed |
| [ADR-0013](0013-engine-migration.md) | Require performance and parity evidence before adopting Rust | [Superseded by ADR-0016](0016-modular-rust-port.md) |
| [ADR-0014](0014-public-build-data.md) | Separate public distribution data from private playtest inputs | Proposed |
| [ADR-0015](0015-browser-sqlite.md) | Use SQLite on OPFS for browser franchises | Accepted |
| [ADR-0016](0016-modular-rust-port.md) | Begin a modular Rust port alongside Phase 3P | Accepted |
| [ADR-0017](0017-player-development.md) | Port annual player development against a frozen season snapshot | Accepted |
| [ADR-0018](0018-shot-resolution.md) | Port shot generation and conversion before changing game orchestration | Accepted |
| [ADR-0019](0019-name-seed-data.md) | Version the generated player and staff name lists | Accepted |

## Recording a decision

1. Check the register before choosing an ID. Copy the [template](template.md) to `NNNN-short-kebab-case-title.md`. Use the next unused four-digit number, currently **0020**. Resolve numbering collisions before merging. Never reuse a published ID.
2. Document one decision per record. Include the problem, alternatives, consequences and how to verify the outcome. Link evidence when available. Start as **Proposed** and add a row above in the same change.
3. After review, set the record and index to **Accepted** or **Rejected**. Record the review date and reason. Keep rejected proposals for context. Cite the ADR ID in implementation changes.
4. To change an accepted decision, write a new ADR. When accepted, mark the old one **Superseded** and link the two records in both directions. Preserve the earlier rationale. Update the overview if the design changes.

[Project README](../../README.md)
