# Contributing

Use an issue to report a reproducible problem with the operating system, Zotero version, plugin version and relevant console error. Use synthetic documents and images; omit real library backups, private paths and credentials.

Before submitting a change:

```sh
npm ci
npm run check
npm run vendor:check
npm test
npm run build
```

Reader changes also need the native checks in [docs/VALIDATION.md](docs/VALIDATION.md). Record the actual environment and distinguish automated tests from manual acceptance.

Keep the source PDF and native annotation items intact. Never change the fifth argument of `Zotero.PDFWorker.export` to `true`: that transfers annotations out of the library. Keep file writes atomic, preserve recoverable image records and update the documentation when the on-disk format changes.

The runtime intentionally uses no network requests. Do not add telemetry, uploads or remote image loads without a separately discussed design.
