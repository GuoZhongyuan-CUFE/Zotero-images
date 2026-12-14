# Changelog

## Zotero-images V 1.0.0 (1.0.0) — 2026-12-14

First release under independent repository [GuoZhongyuan-CUFE/zotero-page-images-plus](https://github.com/GuoZhongyuan-CUFE/zotero-page-images-plus), combining `YIKUYOO/zotero-page-images` and the annotation-comment image workflow from `LXX006/zotero-rich-annotation`.

- **Independent plugin identity & Zotero 10.0.10 compatibility**:
  - Switched plugin ID to `zotero-images@guozhongyuan-cufe.github.io`, name to `Zotero-images`, version to `1.0.0`, and `update_url` / `homepage_url` to `GuoZhongyuan-CUFE/zotero-page-images-plus`.
  - Widened `strict_max_version` to `10.*` and added `update.json` generation in `scripts/build.py`.
  - Hardened `bootstrap.js` and `images.js` against `null` main window during cold startup (`onMainWindowLoad` / `onMainWindowUnload`).
- **Annotation-comment image embedding (`extension/comment-images.js`)**:
  - Added non-invasive comment image insertion via header/popup `插图` button, `Ctrl+V` inside the comment box, and drag-and-drop onto annotation cards.
  - Stores PNG/JPEG/GIF/WebP (up to 20 MB, magic-byte validated) via `Zotero.Attachments.importEmbeddedImage()` under per-PDF `page-images-comment-assets:<pdfKey>` resource notes, with `zra-image:` compatibility.
  - Renders uncropped (`object-fit: contain`) thumbnail galleries below comments with lightbox zoom and one-click token removal.
  - Fixed Gecko `requestAnimationFrame` receiver binding in `scheduleSync()` so re-opening annotation popups reliably renders both the `插图` button and thumbnails.
- **Page-overlay drag selection fix (`extension/images.js`)**:
  - Prevented Zotero's `pdf_view_PDFView` window-capture `mousedown` handler from starting text selection behind dragged cards (`_pointerDownTriggered` / `_clearPointerAction()` + `user-select: none` during drag).
- **Documentation & tests**:
  - Added `README.md`, `README.en.md`, `docs/USAGE.md` screenshots and clear upstream MIT attributions.
  - Added cross-platform zero-dependency regression tests `tests/comment-images.test.cjs` and `tests/drag-selection.test.cjs`.

---

## Upstream 1.0.0-beta.1 — 2026-09-26 (YIKUYOO/zotero-page-images)

Initial public experimental release.

- Place, move, resize, caption, collapse, hide and restore local image cards in the Zotero PDF reader.
- Export a new PDF containing image cards and native annotations.
- Save attachment-specific JSON backups with source fingerprint checks and atomic writes.
- Use “图片” throughout the interface and refine the menu and card appearance.
- Include automated regression tests, a reproducible XPI builder and CI.

Full native installation/restart acceptance remains pending; see `docs/VALIDATION.md`.
