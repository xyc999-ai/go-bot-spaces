# Contributing

Start from `main` on a topic branch. Use `feat(spaces): ...`, `fix(spaces): ...`
or `docs: ...` commit and PR titles. Keep unrelated changes separate.

Add an ordinary static browser application under `spaces/<public-id>/`. Add its
English and Chinese display metadata, build command, output directory and real
screenshots to `publish.json`. IDs are stable lowercase words separated by hyphens.
Do not add a special runtime manifest or impose an internal asset layout.

Spaces do not have market categories. The optional `icon` field selects a
monochrome list icon: `wallet`, `calendar`, `map`, `gamepad`, `layers` or `book`.
Missing or unknown names use `layers`. Screenshots remain available for the
Web/Desktop market; the mobile market uses a text list without screenshots.

The output must contain `index.html` and all code/media it needs, use relative
asset URLs, and fit the Host's 512 MiB / 4096-file application limits. Keep source
editable using normal tools. Use the Space SDK for private JSON and uploads.
Build for phones first, test touch/keyboard interactions, and preview/check the
application using tools appropriate to the project. Screenshots show the actual
application. Preserve third-party licenses and attribution where applicable.

Run `npm test` and `node scripts/pack.mjs <id>` before submitting. CI checks all
registered applications, but publishing is a separate maintainer action. A single-project publication reuses
the other packages from the previous complete Release; all packages, assets.zip
and the current catalog are published in one Release. Do not
commit build output, generated catalogs by hand, credentials or demo recordings.
