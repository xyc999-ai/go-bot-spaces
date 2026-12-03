# Go Bot Spaces

Public applications for [Go Bot](https://github.com/xyc999-ai/go-bot). Browse the
Space market in your client and install applications onto your own Host. Each
installation becomes an ordinary, editable Space with independent private data.

## Repository

- `spaces/<id>/`: ordinary application source; authors choose the layout and tools.
- `publish.json`: author-maintained display metadata and build configuration.
- `catalog.json`: generated market directory pointing to published Release assets.
- `scripts/`: package validation, packaging and publication.

Run `npm test`, then `node scripts/pack.mjs travel-planner` to build an installable
ZIP under `.output/`. Python 3 and Node.js 22.12+ are required. Applications can
use the Host's React, Three.js and `@go-bot/spaces` SDK; CI prepares those from the
pinned Go Bot commit in `toolchain.json`. Locally, use the same shared dependency
environment or install the project's declared dependencies normally.

## Publish

Merge reviewed source changes into `main`, then run **Publish Space** in Actions
with a public Space ID. CI builds that application, packages it, uploads a GitHub
Release, and only then commits its new entry to `catalog.json`. Existing entries
remain available if a build or upload fails. Publication is explicit; normal
commits and pull requests never publish packages. For command-line publication,
push an explicit tag `publish/<id>/<label>` pointing to the reviewed commit; it
runs the same workflow.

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
private to each account. Public IDs such as `travel-planner` identify catalog
entries; local UUIDs identify independent installed instances.

The first market supports installation only. Installed items have a disabled
**Installed** label; use the regular Space list to enter them. There is no
uninstall, update, managed preview, release-history or rollback interface.

See [CONTRIBUTING.md](CONTRIBUTING.md) for adding applications.
