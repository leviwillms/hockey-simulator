# Hockey Simulator · Cross-platform architecture

**Design proposal · 29 December 2026 · Baseline: Phase 3P candidate**

Keep the browser a permanent way to play. Players should be able to open a link, start a franchise without signing in, play offline after setup, and take that franchise to another device. The same hockey rules should apply in a browser, on a phone and on a desktop.

Start by moving the existing JavaScript engine into a dedicated worker and separating active franchise data from history. These changes address the two largest risks to a long career: UI stalls and work that grows with every completed season. In parallel, [port rules to Rust](adr/0016-modular-rust-port.md) in isolated modules, using Phase 3P as the reference. Measure before changing the playable engine.

## What players can expect

| Where | How to start | What is stored locally |
| --- | --- | --- |
| Web | Open an HTTPS link. Offer installation as a progressive web app (PWA) where supported. | [SQLite WASM on OPFS](adr/0015-browser-sqlite.md) stores franchises in the hosted build. A service worker caches a versioned build and the data required to play offline. |
| Windows, macOS and Linux | Download an installer or application bundle. Evaluate storefronts after direct builds pass testing. | The installed app owns a local SQLite database and supports file import and export. |
| iOS and Android | Offer the web version first. Test packaged apps through TestFlight and Google Play testing before store submission. | The installed app uses its own local database and the system file picker or share sheet. |

A player can start in a desktop browser, export a `.rink` file, import it on a phone and resume at the same decision. These become independent copies. A player switching back must transfer the newer file. Automatic synchronization, multiplayer and account services are outside the first release.

The existing standalone HTML build remains useful for private playtests. Keep it available until the hosted build passes offline and migration tests. When moving from a downloaded file to a website, prompt players to export before switching. The website cannot assume access to the old browser storage.

## Why this design

The Phase 3P candidate already reuses roster and financial calculations during an AI trade search. It discards the cache after the search and checks a proposed deal again before applying it. This preserved the final serialized state in both recorded comparisons.

| Recorded Node workload | Phase 3O | Phase 3P | Interpretation |
| --- | ---: | ---: | --- |
| 2026 opening fortnight, 404 games | 2.96 s | 4.29 s | The sample got slower. Recheck roster repair and waivers. |
| 2035 days 57–70, 343 games | 85.40 s | 13.19 s | The mature run benefited from the trade optimization. |
| Day 63 within that mature run | 78.37 s | 2.03 s | Most of the gain came from one AI trade day. |

Each row compares identical starting inputs across versions. The two fortnights cover different workloads. These are single profiled runs under concurrent load. They do not establish browser frame rates or general speedups.

The opening save was 10.46 MB. The mature save was 93.20 MB with 12,814 player records, including 5,775 retired players. The UI still serializes the whole world on the main thread, tries local storage and also writes the string to IndexedDB. Gamecast advances a fixed amount on a 150 ms timer and rebuilds its feed. These are separate sources of delay. Moving computation off the UI thread improves responsiveness, while reducing scans and writes improves throughput.

Evidence comes from the Phase 3P source archive, specifically `docs/PHASE3P-PERFORMANCE.md`, the fresh and mature comparison JSON files in `audit-evidence/phase3p-performance/`, and `src/ui.js` functions `run`, `save`, `tickLive` and `renderLive`. The archive reports 48 passing regression suites. Browser playback and durable write latency still need measurement.

## Runtime and ownership

```mermaid
flowchart TB
    UI["Shared responsive UI · screens, input, gamecast"]
    Host["Session controller · command queue and progress"]
    Core["One simulation owner · rules, calendar, RNG"]
    Active["Active world · indexes and recent summaries"]
    Storage["Save and history interface"]
    Web["Web · SQLite WASM on OPFS"]
    App["Installed apps · SQLite"]
    File["Portable .rink archive"]

    UI -->|Commands and queries| Host
    Host -->|Small view updates and decisions| UI
    Host --> Core
    Core --> Active
    Host --> Storage
    Storage --> Web
    Storage --> App
    Storage <--> File
```

Each build selects one storage adapter. The session controller and engine run together outside the UI thread. In a browser, use a dedicated Web Worker. In an installed build, start with the same worker in a Tauri 2 webview and send bounded storage requests to the native host. Verify worker and IPC behavior on each target. If a native engine later earns its place, run it on a dedicated native thread behind the same interface.

**One writer per franchise.** Only the session controller may commit mutations. The UI owns navigation, filters and playback position. Move existing direct UI mutations, such as setting the club's competitive window, into validated commands before switching execution contexts. A second tab can read the latest committed revision. Guard every write against the stored revision so two tabs cannot silently overwrite each other.

**Small messages.** Define a TypeScript contract shared by the UI, worker and headless test runner. Validate commands and results at runtime. The UI requests only the data a screen can display. A single roster query returns that team's rows and cap summary. History queries take a player ID, season range and page size.

| Example | Contract |
| --- | --- |
| Advance | Send a unique command ID, franchise ID, expected revision, day limit and stop conditions. Reject stale commands before mutation. |
| Progress | Report completed days, current date and the latest committed revision. Keep progress distinct from confirmation that a save succeeded. |
| Decision | Stop at the first required intervention. Persist the pending decision and return its stable ID, legal actions and relevant players. |
| Resume | Apply a choice once against its decision ID and revision. Return the previous receipt for a retried command. |
| Cancel | Yield between safe simulation steps, commit the last complete step and return its date. Never interrupt half a trade. |

For example, a 30-day advance can stop after four days when an injury leaves a lineup slot open. Save the injury and pending decision together. After a restart, the player can choose a replacement without replaying the game or advancing the random number generator twice.

## Keep a long franchise responsive

### Simulation

Keep active skaters, goalies, staff, prospects, current contracts, outstanding rights, picks, live obligations, schedules, standings and pending events in memory. Retain the rolling statistics a rule needs, including recent deployment used by contract negotiations. A retired player can leave the active roster index while a cap obligation tied to that player's ID remains active.

1. Build a read-only snapshot for each batch of roster, waiver or trade evaluations. Index players by team, contracts by organization, cap charges by paying team and games by day. Keep free agents, rights and active assignments distinct.
2. Preserve existing iteration order, financial rounding and tie breakers. A change in candidate order can change which player the CPU signs even when values match.
3. Revalidate accepted actions against current state. Invalidate affected summaries after a mutation. Test retained salary, affiliate transfers, waivers, qualifying offers and offseason rollover against the original scan-based calculations.
4. Separate immutable seasons, retired careers, past transactions and finished game timelines into indexed history records. Load details on demand. Reconcile archived totals against the original game and season ledgers.

Run a single deterministic command stream within a franchise. Parallelize independent audit seeds first. Parallel game execution would require a separate design for random streams, injury ordering and the order in which results affect other games.

### Gamecast and mobile UI

Use the recorded timeline as the source of truth. On each frame, derive the clock from monotonic elapsed time, playback speed and the last pause or speed change. Consume every newly due event once, even if a frame arrives late. Update changed counters and append new rows. Render a bounded window of the feed with older entries available on scroll.

When the app goes into the background, pause playback and preserve its cursor. On resume, reset the clock anchor. A skipped replay must end on the recorded box score. Watching, pausing and replaying must leave franchise state and randomness unchanged.

Keep desktop tables and side-by-side trade evaluation. On phones, show each team's assets in a separate view with a persistent offer summary. Make sorting, full player profiles and cap warnings available without hover. Test keyboard navigation, touch targets, text scaling and interrupted sessions on real devices.

## Save, recover and transfer

| Record | Contents | Write pattern |
| --- | --- | --- |
| Franchise header | ID, revision, date, phase, RNG state, next IDs, rules and data versions | Every checkpoint |
| Live records | Changed players, teams, obligations, schedules and pending decisions | Upsert changed records and remove obsolete assignments |
| History | Season summaries, career rows, games and transaction batches | Append once, indexed by franchise, season and entity ID |
| Local preferences | Theme, layout and accessibility choices | Independent of franchise changes |

Share versioned migrations between browser and installed clients. Commit related changes in a single SQLite transaction. Include the expected prior revision, new revision and command receipt. Checkpoint after a management decision, at phase transitions and at bounded intervals during long advances. Start with a maximum of seven simulated days between checkpoints. A forced close can lose uncommitted days, so show the last saved date. Never rely on a final background callback.

If the write fails, keep the last committed state, pause further mutations and allow retry or export of the consistent in-memory state. Report the failure visibly. Request persistent browser storage where available and offer periodic backups. Browser data can still be cleared. Keep application caches separate from franchises so an update cannot purge saves.

**Portable format.** Continue accepting the existing version 1 JSON `.rink` files. For a future format, use a versioned manifest with a franchise ID, revision, schema version, rules version, data pack ID, section sizes and checksums. Include the complete active state, required reference values and all retained history. Omit rebuildable indexes, local settings and bundled artwork. A save must never depend on a database path from the original device.

**Migration.** Export from one committed revision. Stream large sections to bound peak memory. Check declared and expanded sizes, versions, duplicate IDs, references and integrity before activating an import. Migrate in a staging slot, rebuild indexes and verify cap ledgers, pick ownership, game totals, pending decisions and RNG state. Keep the original intact. If a required ruleset is unavailable or the schema is newer, explain the incompatibility and leave the current career untouched.

For a future cloud service, compare each upload's parent revision to the remote head. When both devices have progressed, preserve both branches and let the player choose. Combining two simulated timelines automatically can duplicate assets and invalidate results.

## Build and distribution

| Target | Proposed implementation | Release check |
| --- | --- | --- |
| Hosted browser and PWA | Static HTTPS hosting, versioned assets, web manifest and service worker | First load online, then cold launch offline, play, save and reload. Test updates with an older open tab. |
| Windows | Tauri 2 installer | Clean install, update and restore a franchise on Windows. |
| macOS | Signed and notarized application bundle | Test installation, upgrade and export on supported Macs. |
| Linux | AppImage and a distribution package where useful | Check webview dependencies and file access on named supported distributions. |
| iOS and iPadOS | Tauri 2 mobile shell, TestFlight pilot | Verify file sharing, background recovery, phone and tablet layouts, and app review readiness. |
| Android | Tauri 2 mobile shell, Google Play testing | Verify file picker, process death recovery and long runs on a midrange phone. |

Build application code and data as separate versioned artifacts. Cache essential assets before displaying an offline-ready indicator. Lazy-load optional artwork with a local fallback. Activate an update only after the current session checkpoints and closes. Keep the previous compatible build and backup through migration.

Use a fictional or otherwise cleared dataset for public builds until redistribution rights for every included roster, logo, portrait and font are documented. Keep raw imports, personal saves, signing credentials and large private benchmark fixtures out of public source control. Remove hard-coded personal defaults before sharing the prototype. This proposal covers architecture only and grants no asset permissions.

## Delivery plan and acceptance tests

Each stage can ship independently once its checks pass. Keep the previous reader and original fixtures for rollback. Rust rule development runs alongside these stages. Stage 6 governs production adoption.

| Stage | Deliverable | Evidence required to proceed |
| --- | --- | --- |
| 1 · Establish the baseline | Repeat the Phase 3P opening and mature runs. Measure trade days, waivers, free agency, camp and UI stalls separately. | Identical inputs, pinned engine and data, recorded hardware, browser and runtime. Separate engine, serialization, storage and render times. |
| 2 · Isolate simulation | Worker, command interface, bounded progress and elapsed-time gamecast. | Match the headless reference after every command. Cancel and resume without lost decisions. Verify replay at every speed. |
| 3 · Bound per-day work | Batch indexes, history records, incremental persistence and portable imports. | Compare against full scans. Inject failed writes, concurrent tabs and interrupted migrations. Recover the last complete revision. |
| 4 · Share a browser build | Responsive hosted alpha and offline installation. | Test online-to-offline launch, upgrades and export on desktop and mobile browsers. No account required. |
| 5 · Package desktop and mobile | Tauri builds with SQLite, native file access and mobile lifecycle handling. | Resume the same portable save on every target, execute the same decisions and compare the resulting world. |
| 6 · Reassess the engine | Profile remaining CPU work on reference devices. | Consider switching a verified module only after end-to-end measurements and parity checks on both native and WebAssembly builds. |

### How to measure success

For each release candidate, run the same scripted management decisions across multiple seeds. Use the opening season and matched calendar windows in years 10 and 30. Measure ordinary days and exceptional days separately. Record warm-up policy, number of runs, medians, 95th percentiles, peak memory and the worst observed pause. Publish browser and installed results separately.

These are **proposed engineering targets** for a reference desktop. Select the exact hardware before enforcing them. Establish separate mobile budgets from real-device tests.

| Metric | Initial target |
| --- | --- |
| Median engine time for 30 regular-season days with all modeled leagues | Under 1 second |
| Median full regular season with scripted decisions | Under 10 seconds |
| Year 30 versus year 1 median time for comparable windows | At most 20% slower |
| 95th percentile input-to-feedback time during simulation | Under 100 ms |
| 95th percentile ordinary incremental autosave, through transaction completion | Under 100 ms |
| Lost or duplicated goals, transactions, pending decisions and draft rights | Zero |

The correctness gate applies even if performance improves. For unchanged JavaScript behavior, compare full serialized states and RNG after matching actions. When storage layout changes, reconstruct a canonical logical state and compare all records, including history. For each Rust module, specify integer widths, random draws, rounding, ordering and date handling before running the same fixtures natively and in WebAssembly. Stop at the first difference and retain the input that reproduces it.

### Decisions deliberately left open

- **Frontend.** Introduce TypeScript at the command boundary first. React is a candidate for the shared UI. Replacing every screen is independent of the performance work.
- **Engine.** Decide when to enable each Rust module in production using the evidence above. Keep files, clocks, threads and database access behind host interfaces. Avoid maintaining two diverging rule implementations.
- **Release scope.** Confirm minimum operating systems, device budgets and public data rights before announcing support. Storefronts and cloud sync can follow the offline release.

## Primary technical references

- [Tauri 2 platform support](https://v2.tauri.app/) and [distribution guides](https://v2.tauri.app/distribute/)
- [Rust WebAssembly target and platform limitations](https://doc.rust-lang.org/rustc/platform-support/wasm32-unknown-unknown.html)
- [Worker messaging and data transfer](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers)
- [PWA installation](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable) and [offline caching](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Caching)
- [SQLite WASM persistence](https://sqlite.org/wasm/doc/trunk/persistence.md) and [browser storage eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/), [TestFlight](https://developer.apple.com/testflight/) and [Google Play test tracks](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en)
