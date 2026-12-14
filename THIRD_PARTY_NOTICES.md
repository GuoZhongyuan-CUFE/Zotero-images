# Third-party notices and upstream attribution

## Upstream Zotero plugins (MIT License)

This project (`Zotero-images` / `zotero-page-images-plus`, maintained at https://github.com/GuoZhongyuan-CUFE/zotero-page-images-plus) is a derivative mashup built upon two MIT-licensed open-source Zotero 10 plugins:

1. **YIKUYOO/zotero-page-images** (`v1.0.0-beta.1`)
   - Source: https://github.com/YIKUYOO/zotero-page-images
   - License: MIT
   - Role: Provided the base plugin architecture (`manifest.json`, `bootstrap.js`, `core.js`, `images.js`), PDF page-overlay image cards, PDF export with native annotations, JSON backup/restore, and reproducible XPI build/test harness.

2. **LXX006/zotero-rich-annotation** (`v0.3.3`)
   - Source: https://github.com/LXX006/zotero-rich-annotation
   - Derived from: https://github.com/qrkks/zotero-annotation-markdown
   - License: MIT
   - Role: Inspired and informed the annotation-comment image embedding design (`comment-images.js`), including Zotero-native `importEmbeddedImage` storage under per-PDF tagged resource notes, magic-byte image validation, Gecko cross-compartment `Components.utils.cloneInto` handling, capture-phase clipboard/drop interception, and `zra-image:` reference compatibility.

## Bundled runtime dependency: pdf-lib 1.17.1

- Source: https://github.com/Hopding/pdf-lib
- Package: https://www.npmjs.com/package/pdf-lib/v/1.17.1
- Copyright (c) 2019 Andrew Dillon
- License: MIT; retained in `extension/PDF-LIB-LICENSE.txt` and every XPI.
- Distribution: upstream `dist/pdf-lib.min.js`, wrapped in a local export scope for Zotero's script loader. The minified upstream code is otherwise unchanged.

`npm run vendor:check` compares the bundled code and license with the exact npm dependency pinned by `package-lock.json`. To regenerate the wrapper after an intentional dependency change, run `node scripts/vendor.cjs`.

The pdf-lib browser bundle contains upstream transitive code. Embedded notices are retained, and `extension/THIRD-PARTY-LICENSES.txt` includes the licenses for `@pdf-lib/standard-fonts`, `@pdf-lib/upng`, `pako`, `tslib`, and the zlib-derived code notice. These notices are included in every XPI. Development dependencies, including jsdom, are not packaged into the XPI. Their package metadata and licenses remain available through the locked npm installation.

The project does not distribute Zotero source code, third-party PDFs, or document translations. `examples/image.png` is an original synthetic test card covered by the project MIT license.
