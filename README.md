# Hockey Simulator

An offline-first hockey management game about building a franchise over decades. Draft prospects, negotiate contracts, manage the salary cap and see how today's decisions shape a team years later.

**Project status** · The Phase 3P JavaScript prototype runs locally with generated player rosters. The public build omits private roster imports, portraits, logos, fonts and saved franchises. It retains team references and aggregate calibration data. See [ADR-0014](docs/adr/0014-public-build-data.md) for the release review still required.

## Play and test

With Node.js 22 or newer and npm, run these commands from the repository root. The public build and tests use built-in Node modules.

```sh
npm run build
npm test
```

Open `dist/index.html` in a browser. The build embeds the scripts and styles in that file. The tests rebuild it, start a generated franchise, advance the simulation, check save serialization and run the self-contained regression suites.

The original private build is available through `npm run build:private`. It requires the matching Phase 3P data, assets and full calibration inputs in a separate private working copy. Run `npm run test:full` there for the original suite. Some tests also need audit fixtures or browser tooling. Keep private inputs and the resulting `Rink-Office.html` out of commits. The public builder selects only the aggregate calibration fields even when private inputs are present.

## Generated names

The [v1 name lists](data/seeds/names-v1.json) are bundled for offline use. Careers keep each assigned name and the list version. List order affects seeded results, so create a new version for additions or reordering. See [ADR-0019](docs/adr/0019-name-seed-data.md).

## Start here

| Document | What you'll find |
| --- | --- |
| [Cross-platform architecture](docs/ARCHITECTURE.md) | How the simulation, UI and saves fit together, with performance measurements and release criteria |
| [Decision register](docs/adr/README.md) | Numbered decisions, alternatives, trade-offs and review status |
| [ADR template](docs/adr/template.md) | A starting point for recording the next decision |

## Where the game is headed

Keep [browser play](docs/adr/0002-offline-browser-play.md) available alongside proposed Windows, macOS, Linux, iOS and Android applications. A player should be able to [transfer a franchise](docs/adr/0008-portable-franchise-saves.md) between devices and resume at the same pending decision.

The current prototype runs a [seeded JavaScript simulation](docs/adr/0003-deterministic-simulation.md). The next design work focuses on long careers. The [trade evaluation cache](docs/adr/0004-trade-evaluation-cache.md) reduced a large late-career delay in one matched test. The proposal separates [background simulation](docs/adr/0005-simulation-worker.md), [incremental saves](docs/adr/0015-browser-sqlite.md) and [gamecast playback](docs/adr/0010-gamecast-playback.md) so each can be measured independently.

## Rust migration and storage

The [Rust workspace](rust/README.md) ports rules incrementally under [ADR-0016](docs/adr/0016-modular-rust-port.md). JavaScript remains the playable engine. Cargo is only needed for port development. [ADR-0015](docs/adr/0015-browser-sqlite.md) selects SQLite WASM on OPFS for the hosted browser client. The standalone prototype still uses its original save path.

## Working on the design

Record each durable choice in a [numbered ADR](docs/adr/0001-record-decisions.md). Link the decision from the change that implements it. Keep accepted decisions distinct from proposals and preserve the history when a decision changes.
