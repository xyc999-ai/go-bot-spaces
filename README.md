# Go Bot Spaces

Public applications for [Go Bot](https://github.com/xyc999-ai/go-bot). Browse the
Space market in your client and install applications onto your own Host. Each
installation becomes an ordinary, editable Space with independent private data.

## Repository

- `spaces/<id>/`: ordinary application source; authors choose the layout and tools.
- `publish.json`: author-maintained display metadata and build configuration.
- `catalog.json`: generated market directory pointing to published Release assets.
- `scripts/`: package validation, packaging and publication.

Run `npm test`, then `node scripts/pack.mjs growing-city` to build an installable
ZIP under `.output/`. Python 3 and Node.js 22.12+ are required. Applications can
use the Host's React, Three.js and `@go-bot/spaces` SDK; CI prepares those from the
pinned Go Bot commit in `toolchain.json`. Locally, use the same shared dependency
environment or install the project's declared dependencies normally.

## Spaces

| Source | 中文名 | English name |
| --- | --- | --- |
| `spaces/growing-city` | 生长之城 | Growing City |
| `spaces/cloud-isles` | 云屿漫游 | Cloud Isles |
| `spaces/skate-park` | 滑板公园 | Skate Park |
| `spaces/portal` | 传送门 | Portal |
| `spaces/money-desk` | 记账工作台 | Money Desk |
| `spaces/habit-tracker` | 习惯打卡 | Habit Tracker |
| `spaces/travel-journal` | 旅行手帐 | Travel Journal |

All applications are ordinary Vite source projects. CI runs each project's
locked dependency install, optional tests and build, then packages its complete
`dist` with the editable source. GLB models, WASM decoders, images, fonts and audio
are packaged like other application files; Three.js requires no separate CI mode.
Project-specific dependency versions are pinned in each `package-lock.json`.
Source listings in `publish.json` become market entries only after an explicit
successful Release; `catalog.json` remains the published directory.

The three everyday applications have a persistent Chinese/English toggle, independent
private JSON data, phone and desktop layouts, and no Agent or plugin business
integration. Money Desk tracks manual CNY entries; Habit Tracker provides check-ins
and calendar backfill; Travel Journal keeps itineraries, photo memories and packing.
Fresh installations do not include the sample data used in market screenshots.

See each project's `SOURCE.md` and `LICENSE` for provenance and third-party terms.
The repository license does not relicense third-party projects or media.

## Publish

Merge reviewed source changes into `main`, then run **Publish Space** in Actions
with `all` (the default) to publish every application in `publish.json`, or enter
a public Space ID to publish only that application. Leaving the input blank also
means `all`. CI builds every selected application first, uploads a separate GitHub
Release for each, and only then commits their entries to `catalog.json`. Existing
entries remain available if a build or upload fails. A retry reuses complete
Releases already uploaded for that source commit; it never replaces their assets.
Publication is explicit; normal
commits and pull requests never publish packages. For command-line publication,
push an explicit tag `publish/<id>/<label>` pointing to the reviewed commit; it
runs the same workflow. Use `publish/all/<label>` to publish all applications.

Release tags use `<id>-<source-commit>`; no manual application version bump is
needed. Published assets are never replaced. The catalog lists the latest
published package for each public ID. Hosts do not update existing installations.

The package has `project/` (source) and `app/` (complete static output containing
`index.html`). These are transport folders only. Host installation places source
under `workspaces/spaces/<local UUID>/`, publishes the app through its existing
Space engine, and deletes temporary package files. It does not run package code,
install npm dependencies, or require a copy of `dist/` in the source workspace.

Do not ship personal SDK data, uploaded content, account IDs, tokens, caches,
`node_modules`, or private configuration. Application-owned media and defaults
may be bundled. Runtime data and uploads use the ordinary Space SDK and remain
private to each account. Public IDs such as `growing-city` identify catalog
entries; local UUIDs identify independent installed instances.

The first market supports installation only. Installed items have a disabled
**Installed** label; use the regular Space list to enter them. There is no
uninstall, update, managed preview, release-history or rollback interface.

See [CONTRIBUTING.md](CONTRIBUTING.md) for adding applications.
