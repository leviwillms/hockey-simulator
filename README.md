# Hockey Simulator

An offline-first hockey management game about building a franchise over decades. Draft prospects, negotiate contracts, manage the salary cap and see how today's decisions shape a team years later.

**Project status** · The playable prototype is in private testing. This public repository currently contains design documentation. There is no game executable, hosted build or source distribution here yet.

## Start here

| Document | What you'll find |
| --- | --- |
| [Cross-platform architecture](docs/ARCHITECTURE.md) | How the simulation, UI and saves fit together, with performance measurements and release criteria |
| [Decision register](docs/adr/README.md) | Numbered decisions, alternatives, trade-offs and review status |
| [ADR template](docs/adr/template.md) | A starting point for recording the next decision |

## Where the game is headed

Keep [browser play](docs/adr/0002-offline-browser-play.md) available alongside proposed Windows, macOS, Linux, iOS and Android applications. A player should be able to [transfer a franchise](docs/adr/0008-portable-franchise-saves.md) between devices and resume at the same pending decision.

The current prototype runs a [seeded JavaScript simulation](docs/adr/0003-deterministic-simulation.md). The next design work focuses on long careers. The [trade evaluation cache](docs/adr/0004-trade-evaluation-cache.md) reduced a large late-career delay in one matched test. The proposal separates [background simulation](docs/adr/0005-simulation-worker.md), [incremental saves](docs/adr/0007-incremental-persistence.md) and [gamecast playback](docs/adr/0010-gamecast-playback.md) so each can be measured independently.

## Working on the design

Record each durable choice in a [numbered ADR](docs/adr/0001-record-decisions.md). Link the decision from the change that implements it. Keep accepted decisions distinct from proposals and preserve the history when a decision changes.
