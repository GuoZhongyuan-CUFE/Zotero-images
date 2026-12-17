# Zotero-images V 1.0.1 (Zotero Page Images Plus)

![Zotero 7-10](https://img.shields.io/badge/Zotero-7.0%20--%2010.*-cc2936?style=flat-square)
![Version 1.0.1](https://img.shields.io/badge/Release-v1.0.1-2563eb?style=flat-square)
![License MIT](https://img.shields.io/badge/License-MIT-16a34a?style=flat-square)
![Offline Tests](https://img.shields.io/badge/Offline_Tests-5%2F5_Passing-0f766e?style=flat-square)

[中文文档](README.md) · [What's New in v1.0.1](#whats-new-in-v101-changes-after-v100) · [Visual Showcase](#visual-showcase) · [Releases](https://github.com/GuoZhongyuan-CUFE/zotero-page-images-plus/releases) · [Changelog](CHANGELOG.md) · [Validation Status](docs/VALIDATION.md)

An enhanced image annotation plugin for **Zotero 7 / 8 / 9 / 10** (natively verified on **Windows 11 / Zotero 10.0.10–10.0.11 64-bit**, with cross-version core API fallbacks implemented for Zotero 7 / 8 / 9). Place, move, resize, caption, fold, color-code, and export floating image cards directly on PDF pages **and** embed/preview images directly inside Zotero's native PDF annotation comments.

---

## What's New in v1.0.1 (Changes After v1.0.0)

1. **Per-Image Independent Color Picker — 14 High-Contrast Themes (8 Zotero Highlight Colors + 6 Academic Palettes)**
   - Each floating card now carries its own inline color-dot button in the header (and a matching selector inside the double-click zoom dialog), letting different cards on the same PDF use different colors independently.
   - Includes all **8 native Zotero highlight colors** (Yellow, Red, Green, Blue, Purple, Magenta, Orange, Gray) so floating image borders match the exact highlight color of their referenced sentences.
   - Retains **6 curated academic palettes** (`深海钴蓝` default, `墨青黛绿`, `极简墨黑`, `藏青深顶栏`, `学院靛紫`, `胭脂酒红`), widens the floating picker menu to `232px` so full Chinese labels never truncate, persists each image's `theme` in local JSON backups, and renders per-card colors during PDF export.
2. **Higher-Contrast Card Borders & Bold Heiti Captions**
   - Upgraded card frames to `2px` solid colored borders with bold Heiti (`700 12px "SimHei", "Microsoft YaHei", "PingFang SC"`) titles and centered alignment inside `24px` minimized bars.
3. **Smart Per-Page Layer Ordering (Expanded Priority + Bottom-to-Top Stack)**
   - **Expanded cards always stay above collapsed bars**: collapsed caption bars (`z-index: 25+`) never slice across expanded image cards (`z-index: 200+`) on the same page.
   - **Bottom-most on top when multiple cards are expanded**: cards in each group are ordered top-to-bottom by screen `y` coordinate (lower cards sit on top), elevated to `z-index: 400` while dragging, and drawn top-to-bottom during PDF export so overlapping cards match reader stacking.

---

## Attribution & Lineage

This project (`zotero-page-images-plus`) is a mashup and heavy modification built on top of two MIT-licensed open-source Zotero 10 plugins:

1. **[YIKUYOO/zotero-page-images](https://github.com/YIKUYOO/zotero-page-images)** (`v1.0.0-beta.1`, MIT License)
   - Serves as the base codebase for floating PDF page-overlay image cards, coordinate persistence, local JSON backup/restore, and `pdf-lib`-powered PDF export preserving Zotero native annotations.
2. **[LXX006/zotero-rich-annotation](https://github.com/LXX006/zotero-rich-annotation)** (`v0.3.3`, MIT License; derived from [qrkks/zotero-annotation-markdown](https://github.com/qrkks/zotero-annotation-markdown))
   - Inspired and informed the annotation-comment image embedding workflow: storing images via `Zotero.Attachments.importEmbeddedImage()` under a per-PDF tagged resource note, magic-byte validation, Gecko cross-compartment `Components.utils.cloneInto` handling, capture-phase paste/drop interception, and `zra-image:` reference compatibility.

Full credit goes to **YIKUYOO**, **LXX006**, and **qrkks**.

<details>
<summary>Click to view v1.0.0 baseline integration & compatibility fixes</summary>

- **Zotero 10.0.10 (64-bit, Gecko 140) compatibility**: Added the required `applications.zotero.update_url` field in `manifest.json`, widened `strict_max_version` to `10.*`, and hardened `bootstrap.js` / `images.js` against `null` main window during cold startup (`onMainWindowLoad` / `onMainWindowUnload`).
- **Non-invasive annotation-comment image embedding (`extension/comment-images.js`)**: Works alongside Zotero's native `contentEditable` comment editor without replacing it with a heavy Markdown/LaTeX editor. Supports inserting PNG/JPEG/GIF/WebP (up to 20 MB) via the **插图** header/popup button, `Ctrl+V` inside the comment box, or drag-and-drop onto an annotation card. Renders uncropped (`object-fit: contain`) thumbnails below the comment with lightbox zoom and one-click removal, and reads existing `zra-image:` tokens.
- **Fixed disappearing images on re-opening annotation popups**: Fixed detached `requestAnimationFrame` invocation in Gecko that caused `scheduleSync()` to stall after the first render.
- **Fixed PDF text-selection sticking after dragging page-overlay cards**: Intercepts Zotero's window-capture `mousedown` selection trigger via `_pointerDownTriggered` / `_clearPointerAction()` and toggles `user-select: none` during card drags.

</details>

---

## Two Image Modes & Workflow

```mermaid
flowchart LR
    A["Clipboard / Image File (PNG/JPEG/WebP/GIF)"] --> B{"Choose Mode"}
    B -->|"Reader Toolbar: 图片"| C["Floating Page-Overlay Card"]
    B -->|"Annotation: 插图 / Ctrl+V / Drop"| D["Comment Thumbnail Gallery"]
    C --> C1["14 Per-Card Themes (8 Zotero Highlight Colors)"]
    C --> C2["Smart Layering · 24px Collapse · PDF Export"]
    D --> D1["Managed zpi-image:&lt;Key&gt; Note Attachment"]
    D --> D2["Lightbox Zoom · Syncs with Zotero"]
```

| Aspect | Page-Overlay Images (from `zotero-page-images`) | Comment-Embedded Images (from `zotero-rich-annotation`) |
| --- | --- | --- |
| **Entry points** | **图片** button in the reader toolbar | **插图** button on annotation header/popup, `Ctrl+V` in comment box, or drag-and-drop |
| **Storage** | Local `<Zotero Data Dir>/page-image-notes/<libraryID>-<key>.json` | Native Zotero embedded image attachments under a `page-images-comment-assets:<pdfKey>` note |
| **Zotero sync** | Local only (use JSON backup to migrate) | Syncs via Zotero data + file/WebDAV sync |
| **Included in "Export PDF (with images)"** | **Yes** (preserves each card's color theme & stacking order) | No (comment text retains `zpi-image:` tokens) |

---

## Visual Showcase

### 1. Per-Image 14-Color Picker & Zotero Highlight Matching

![14 card color themes and highlight matching showcase](docs/assets/themes-14-showcase.svg)

### 2. Smart Per-Page Layer Ordering (Expanded Priority + Bottom-to-Top)

![Smart per-page layer ordering comparison](docs/assets/layer-order-showcase.svg)

### 3. Floating Page-Overlay Image (Full Card)

![Floating page-overlay image example](docs/assets/page-overlay-card.jpg)

### 4. Zoom Preview, Custom Caption & Theme Editing

![Custom caption modal example](docs/assets/page-overlay-caption.jpg)

### 5. Minimize / Full-Size Toggle

![Minimized floating card example](docs/assets/page-overlay-collapsed.jpg)

### 6. Annotation-Comment Image Embedding

![Annotation comment image popup example](docs/assets/comment-image-popup.jpg)

---

## Getting Started & Upgrading

1. Download `zotero-images-1.0.1.xpi` from [Releases](https://github.com/GuoZhongyuan-CUFE/zotero-page-images-plus/releases).
2. In Zotero, open **Tools → Plugins → gear menu → Install Plugin From File…** and select `zotero-images-1.0.1.xpi`.
   - **Upgrading from `v1.0.0`**: Installs cleanly in-place under the same ID (`zotero-images@guozhongyuan-cufe.github.io`), keeping all existing cards, captions, and comment images intact.
   - **Upgrading from early test build `page-images@local.research`**: Uninstall the old test build first before installing `v1.0.1`; existing `page-image-notes/` data and resource notes are preserved automatically.
3. **Floating page images**: Click **图片** in the PDF reader toolbar → **粘贴图片** or **选择图片…**, click the page to place (`Esc` cancels). Drag the header to move, drag the bottom-right corner to resize, click the header color dot to pick any of the 14 themes for that card, double-click to enlarge and edit captions/themes, click `−` / `+` to toggle between the `24px` minimized bar and full image, and use **图片 → 导出 PDF（含图片）…** to export a new PDF.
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
