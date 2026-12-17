# Changelog

## Zotero-images V 1.0.1 (1.0.1) — 2026-12-17

Enhancement release focused on per-image visual differentiation, highlight-color matching, and multi-card layer ergonomics on top of `v1.0.0`.

- **Per-image independent color themes (14 built-in themes)**:
  - Replaced global PDF-wide styling with per-card color customization persisted in each image record (`theme` field validated cleanly by `core.js`, preserving backward compatibility with `v1.0.0` backups).
  - Added **8 Zotero highlight-matching colors** (`z-yellow`, `z-red`, `z-green`, `z-blue`, `z-purple`, `z-magenta`, `z-orange`, `z-gray`) alongside **6 curated academic palettes** (`cobalt` default, `teal`, `ink`, `navy`, `indigo`, `wine`).
  - Added an inline color-dot picker button on every card header (`[data-theme-picker]`) opening a `232px` grouped popup menu on `document.body` (works on both expanded and `24px` minimized cards without clipping or text truncation), plus a synchronized theme picker inside the double-click zoom modal.
  - Updated `exportCard()` to draw each exported PDF card with its own border, header, and caption colors.
- **High-contrast borders & bold Heiti captions**:
  - Styled cards with `2px` solid borders and bold Heiti (`700 12px "SimHei", "Microsoft YaHei", "PingFang SC"`) header typography with `24px` minimized alignment.
- **Smart per-page layer ordering (`applyPageZIndex` & `sortRecordsForExport`)**:
  - Expanded cards (`z-index: 200+`) always render above minimized bars (`z-index: 25+`) on the same page so collapsed captions never slice through open cards.
  - Within each group, cards stack top-to-bottom by screen `y` coordinate (bottom-most card on top); dragged/resized cards temporarily elevate to `z-index: 400`; `exportPDFTo()` draws per-page records top-to-bottom to match reader stacking.
- **Zotero 7 / 8 / 9 / 10 cross-version compatibility (`strict_min_version: "7.0"`, `strict_max_version: "10.*"`)**:
  - Widened `manifest.json` compatibility range to support Zotero 7, 8, 9, and 10 (verified natively on Windows / Zotero 10.0.10–10.0.11; experimental support for Zotero 7–9).
  - Added Gecko 115 / Zotero 7 fallbacks for `nsIFilePicker.init()` (`win.browsingContext` → `win`), `bootstrap.js` cold-start timers (`Timer.sys.mjs` / `Timer.jsm`), and `Zotero.Utilities.Internal.md5Async` → `md5` (`md5File()`).
- **Documentation & tests**:
  - Added visual SVG showcases (`docs/assets/themes-14-showcase.svg`, `docs/assets/layer-order-showcase.svg`), expanded `README.md`, `README.en.md`, `docs/USAGE.md`, and `docs/VALIDATION.md`.
  - Added zero-dependency regression suites `tests/theme-switcher.test.cjs`, `tests/layer-order.test.cjs`, and `tests/compat-zotero7.test.cjs`.

---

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
