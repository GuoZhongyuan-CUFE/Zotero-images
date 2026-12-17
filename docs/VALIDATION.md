# Validation status / 验证状态

This is an experimental release, not a claim of complete native acceptance.

## Recorded observations — 2026-12-17 (Zotero-images V 1.0.1)

- Verified all 5 zero-dependency offline regression suites (`npm run test:offline`):
  - `tests/comment-images.test.cjs`: magic-byte MIME validation, concurrent resource-note writes, `zra-image:` compatibility, and Gecko `requestAnimationFrame` binding (`ALL_COMMENT_IMAGE_TESTS_PASSED`).
  - `tests/drag-selection.test.cjs`: window-capture `mousedown` selection suppression during card drags (`DRAG_SELECTION_REGRESSION_PASSED`).
  - `tests/theme-switcher.test.cjs`: 14-theme CSS variable injection, per-card color selection via inline header dot & zoom modal, `core.validate()` theme whitelist/fallback, restart persistence, and per-card `exportCard()` rendering (`PER_IMAGE_THEME_TESTS_PASSED`).
  - `tests/layer-order.test.cjs`: expanded-above-collapsed z-index priority, bottom-to-top stacking when multiple cards are expanded regardless of storage insertion order, temporary drag elevation (`zIndex: 400`), and `sortRecordsForExport()` top-to-bottom PDF draw order (`LAYER_ORDER_TESTS_PASSED`).
  - `tests/compat-zotero7.test.cjs`: `manifest.json` `7.0 - 10.*` range, `bootstrap.js` `Timer.jsm` fallback, `nsIFilePicker.init()` `browsingContext` → `win` fallback in both `images.js` & `comment-images.js`, and `md5Async` → `md5` fallback (`ZOTERO_7_TO_10_COMPAT_TESTS_PASSED`).
- Verified JS syntax (`npm run check`) and deterministic `1.0.1` XPI build (`python scripts/build.py`).
- Note on Zotero 7 / 8 / 9: natively verified on Windows 11 / Zotero 10.0.10–10.0.11 (64-bit); Zotero 7–9 core API fallbacks are covered by mocked unit tests and marked experimental until native user reports/install verification on Zotero 7–9.

## Recorded native observations — 2026-12-14 (Zotero-images V 1.0.0)

Environment: Windows 11, Zotero 10.0.10 (64-bit, Gecko 140).

- Verified packaged `.xpi` installation in Zotero 10.0.10 (`update_url` + `strict_max_version: "10.*"`).
- Verified page-overlay floating cards: paste/place, custom caption editing in zoom preview modal, collapse/expand (`−` / `+`) toggle between minimized bar and full image, and dragging without triggering underlying PDF text selection.
- Verified annotation-comment image insertion (`插图` button, `zpi-image:` token persistence, popup re-click rendering, and thumbnail gallery preview).
- Added zero-dependency offline regression tests (`tests/comment-images.test.cjs` and `tests/drag-selection.test.cjs`) covering magic-byte MIME validation, concurrent resource-note writes, `zra-image:` ownership checks, Gecko `requestAnimationFrame` binding on popup rebuilds, and window-capture `mousedown` selection suppression during card drags.

## Recorded native observations — 2026-09-26 (upstream 1.0.0-beta.1)

Environment: Windows, Zotero 10.0.3. The runtime was installed in an earlier candidate and subsequently reloaded from source during development. The final public package has not yet completed install/restart acceptance.

The following operations were exercised against a local test library:

- 24 programmatic checks using the actual Zotero/Gecko APIs: toolbar opening, PNG/JPEG decoding, native image clipboard reading, placement in six PDFs, four viewer rotations, folding, JSON backup merging, preview, and unchanged source fingerprints.
- Actual mouse placement, movement, resizing and folding.
- PDF export of two documents with 76 and 46 pages, retaining respectively 3 and 8 native annotations.
- Independent PDF parsing verified unchanged page counts and extracted source text, expected image bounding boxes, native annotation counts and unchanged source hashes.
- Rendered exported pages and Chinese image captions were visually inspected.

The underlying personal documents, exported copies and raw library logs are intentionally excluded from this public repository. These observations describe development testing; they are not automated native tests runnable from this repository.

## Reproducible automated checks

`npm test` runs 22 Node/jsdom groups plus a bundled-library round trip. The groups cover geometry, invalid inputs, lifecycle, event cancellation, serial writes, failure recovery, captions, soft deletion, backup merging, source-fingerprint checks and PDF export guards. These use simulated Zotero storage/reader APIs and an actual PDF library. `npm run vendor:check` verifies the bundled library against the lockfile installation.

GitHub Actions repeats the JavaScript checks and reproducible XPI build on Windows and Ubuntu. A passing workflow does not prove clipboard, dialog or reader compatibility on those platforms.

## Native acceptance still required before a stable release

- [ ] Install the public XPI into a test Zotero profile and verify exactly one toolbar button.
- [ ] Accept a file through the native image-selection dialog, then cancel a second selection.
- [ ] Verify direct Ctrl+V in the actual PDF reader, including focus in an annotation editor.
- [ ] Use the export button and native save dialog; reopen the resulting PDF.
- [ ] Close and reopen a reader, confirming persisted image geometry and captions.
- [ ] Disable and enable the plugin, confirming that UI and listeners are cleaned up.
- [ ] Quit Zotero normally and restart; verify persisted images and absence of duplicate UI.
- [ ] Test inherent PDF page rotation, crop boxes, encrypted PDFs and signed PDFs, or explicitly reject unsupported cases.
- [ ] Exercise split views and interaction with other reader extensions.

The prior development UI session was stopped before these remaining checks were completed. No stable-release claim should be inferred from the prerelease download.
