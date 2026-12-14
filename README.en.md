# Zotero-images V 1.0.0 (Zotero Page Images Plus)

[中文](README.md) · [Releases](https://github.com/GuoZhongyuan-CUFE/zotero-page-images-plus/releases) · [Issues](https://github.com/GuoZhongyuan-CUFE/zotero-page-images-plus/issues) · [Usage (ZH)](docs/USAGE.md) · [Validation Status](docs/VALIDATION.md)

An enhanced image annotation plugin for **Zotero 10** (verified on **Windows / Zotero 10.0.10 64-bit**). Place, move, resize, caption, and export floating image cards directly on PDF pages **and** embed/preview images directly inside Zotero's native PDF annotation comments.

## Attribution & Lineage

This project (`zotero-page-images-plus`) is a mashup and heavy modification built on top of two MIT-licensed open-source Zotero 10 plugins:

1. **[YIKUYOO/zotero-page-images](https://github.com/YIKUYOO/zotero-page-images)** (`v1.0.0-beta.1`, MIT License)
   - Serves as the base codebase for floating PDF page-overlay image cards, coordinate persistence, local JSON backup/restore, and `pdf-lib`-powered PDF export preserving Zotero native annotations.
2. **[LXX006/zotero-rich-annotation](https://github.com/LXX006/zotero-rich-annotation)** (`v0.3.3`, MIT License; derived from [qrkks/zotero-annotation-markdown](https://github.com/qrkks/zotero-annotation-markdown))
   - Inspired and informed the annotation-comment image embedding workflow: storing images via `Zotero.Attachments.importEmbeddedImage()` under a per-PDF tagged resource note, magic-byte validation, Gecko cross-compartment `Components.utils.cloneInto` handling, capture-phase paste/drop interception, and `zra-image:` reference compatibility.

Full credit goes to **YIKUYOO**, **LXX006**, and **qrkks**.

### Key Additions & Fixes in This Version

- **Zotero 10.0.10 (64-bit, Gecko 140) compatibility**: Added the required `applications.zotero.update_url` field in `manifest.json`, widened `strict_max_version` to `10.*`, and hardened `bootstrap.js` / `images.js` against `null` main window during cold startup (`onMainWindowLoad` / `onMainWindowUnload`).
- **Non-invasive annotation-comment image embedding (`extension/comment-images.js`)**: Works alongside Zotero's native `contentEditable` comment editor without replacing it with a heavy Markdown/LaTeX editor. Supports inserting PNG/JPEG/GIF/WebP (up to 20 MB) via the **插图** header/popup button, `Ctrl+V` inside the comment box, or drag-and-drop onto an annotation card. Renders uncropped (`object-fit: contain`) thumbnails below the comment with lightbox zoom and one-click removal, and reads existing `zra-image:` tokens.
- **Fixed disappearing images on re-opening annotation popups**: Fixed detached `requestAnimationFrame` invocation in Gecko that caused `scheduleSync()` to stall after the first render.
- **Fixed PDF text-selection sticking after dragging page-overlay cards**: Intercepts Zotero's window-capture `mousedown` selection trigger via `_pointerDownTriggered` / `_clearPointerAction()` and toggles `user-select: none` during card drags.

---

## Two Image Modes at a Glance

| Aspect | Page-Overlay Images (from `zotero-page-images`) | Comment-Embedded Images (from `zotero-rich-annotation`) |
| --- | --- | --- |
| **Entry points** | **图片** button in the reader toolbar | **插图** button on annotation header/popup, `Ctrl+V` in comment box, or drag-and-drop |
| **Storage** | Local `<Zotero Data Dir>/page-image-notes/<libraryID>-<key>.json` | Native Zotero embedded image attachments under a `page-images-comment-assets:<pdfKey>` note |
| **Zotero sync** | Local only (use JSON backup to migrate) | Syncs via Zotero data + file/WebDAV sync |
| **Included in "Export PDF (with images)"** | **Yes** (alongside Zotero native annotations) | No (comment text retains `zpi-image:` tokens) |

---

## Screenshots

1. **Floating page-overlay image (full card)** — Place image cards directly on PDF pages, drag the header to move, and drag the bottom-right corner to resize:

   ![Floating page-overlay image example](docs/assets/page-overlay-card.jpg)

2. **Zoom preview & custom caption** — Double-click any card to open the zoom modal and write/save a custom caption (`图片说明`):

   ![Custom caption modal example](docs/assets/page-overlay-caption.jpg)

3. **Minimize / full-size toggle** — Click `−` / `+` on the card header to switch between a compact single-line caption bar and the full image so underlying PDF text remains unobstructed:

   ![Minimized floating card example](docs/assets/page-overlay-collapsed.jpg)

4. **Annotation-comment image embedding** — Click **插图** on an annotation popup/sidebar header (or paste/drop directly) to render full uncropped thumbnails below the comment:

   ![Annotation comment image popup example](docs/assets/comment-image-popup.jpg)

---

## Getting Started

1. Download `zotero-images-1.0.0.xpi` from [Releases](https://github.com/GuoZhongyuan-CUFE/zotero-page-images-plus/releases).
2. In Zotero, open **Tools → Plugins → gear menu → Install Plugin From File…** and select the downloaded `.xpi`.
   > If you previously installed an earlier test build (`page-images@local.research`), uninstall it before installing `Zotero-images` (which uses the independent ID `zotero-images@guozhongyuan-cufe.github.io`). Existing `page-image-notes/` data and Zotero resource notes are preserved automatically.
3. **Floating page images**: Click **图片** in the PDF reader toolbar → **粘贴图片** or **选择图片…**, then click the page to place (`Esc` cancels). Drag the header to move, drag the bottom-right corner to resize, double-click to enlarge and edit a custom caption, click `−` / `+` to toggle between minimized bar and full-size image, and use **图片 → 导出 PDF（含图片）…** to export a new PDF.
4. **Comment images**: Click **插图** on an annotation header/popup, paste an image directly inside the comment box, or drag an image file onto the annotation card. Click any thumbnail to zoom (`Esc` closes); hover and click `×` to remove the token from the comment.

*(UI labels are currently in Chinese.)*

---

## Development & Build

Requires **Node.js 22+**, **npm**, and **Python 3.10+** (standard library only).

```sh
npm ci
npm run check
npm run vendor:check
npm test
npm run build
```

To run the zero-dependency regression tests without `npm ci`:

```sh
npm run test:offline
```

The built `.xpi`, `update.json`, and `SHA256SUMS.txt` are written to `dist/`.

---

## License

MIT licensed — see [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) (including bundled `pdf-lib 1.17.1`, MIT). This is an independent open-source project and is not affiliated with official Zotero.
