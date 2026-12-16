const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const extDir = path.join(__dirname, '../extension');
const core = require(path.join(extDir, 'core.js'));

class MockClassList {
  constructor() { this.set = new Set(); }
  add(...names) { names.forEach(n => this.set.add(n)); }
  remove(...names) { names.forEach(n => this.set.delete(n)); }
  contains(n) { return this.set.has(n); }
}

function matchSel(el, sel) {
  if (!el) return false;
  sel = sel.trim();
  if (sel === '.page') return el.classList.contains('page');
  if (sel === '.page-image-card') return el.classList.contains('page-image-card');
  if (sel === '.page-image-title') return el.classList.contains('page-image-title');
  if (sel === 'img') return el.tagName === 'IMG';
  if (sel === 'button') return el.tagName === 'BUTTON';
  if (sel === 'textarea') return el.tagName === 'TEXTAREA';
  if (sel === '[data-collapse]') return el.dataset.collapse !== undefined;
  if (sel === '[data-theme-picker]') return el.dataset.themePicker !== undefined;
  if (sel === '[data-page-images-toolbar]') return el.dataset.pageImagesToolbar !== undefined;
  if (sel === '[data-page-images-themes]') return el.dataset.pageImagesThemes !== undefined;
  if (sel === '[data-page-images-theme-menu]') return el.dataset.pageImagesThemeMenu !== undefined;
  if (sel === '[data-page-images-theme-option]') return el.dataset.pageImagesThemeOption !== undefined;
  if (sel === '[data-page-images-preview]') return el.dataset.pageImagesPreview !== undefined;
  if (sel === '[data-page-images-preview-theme]') return el.dataset.pageImagesPreviewTheme !== undefined;
  if (sel === '.toolbar .end, .toolbar .right') return el.classList.contains('end') || el.classList.contains('right');
  return false;
}

class MockNode {
  constructor(tag, doc) {
    this.tagName = tag.toUpperCase();
    this.ownerDocument = doc;
    this.parentNode = null;
    this.children = [];
    this.dataset = {};
    this.attributes = new Map();
    this.style = { cssText: '' };
    this.classList = new MockClassList();
    this.textContent = '';
    this.value = '';
    this.clientLeft = 0;
    this.clientTop = 0;
    this.onclick = null;
  }
  set className(v) { this.classList.set = new Set(String(v || '').split(/\s+/).filter(Boolean)); }
  get className() { return Array.from(this.classList.set).join(' '); }
  get isConnected() {
    let c = this;
    while (c) {
      if (c === this.ownerDocument.documentElement) return true;
      c = c.parentNode;
    }
    return false;
  }
  setAttribute(k, v) { this.attributes.set(k, String(v)); }
  getAttribute(k) { return this.attributes.get(k) ?? null; }
  removeAttribute(k) { this.attributes.delete(k); }
  append(...nodes) {
    for (const n of nodes) {
      if (n.parentNode) n.remove();
      n.parentNode = this;
      this.children.push(n);
    }
  }
  remove() {
    if (!this.parentNode) return;
    const i = this.parentNode.children.indexOf(this);
    if (i !== -1) this.parentNode.children.splice(i, 1);
    this.parentNode = null;
  }
  focus() {}
  querySelectorAll(sel) {
    const parts = sel.split(',').map(s => s.trim());
    const out = [];
    const walk = n => {
      for (const ch of n.children) {
        if (parts.some(p => matchSel(ch, p))) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  addEventListener() {}
  removeEventListener() {}
  getBoundingClientRect() { return { left: 100, right: 122, top: 80, bottom: 104, width: 22, height: 24 }; }
}

function createCanvasTracker() {
  const fills = [];
  const strokes = [];
  let currentFill = null;
  let currentStroke = null;
  const ctx = {
    scale() {},
    set fillStyle(v) { currentFill = v; },
    get fillStyle() { return currentFill; },
    set strokeStyle(v) { currentStroke = v; },
    get strokeStyle() { return currentStroke; },
    fillRect() { fills.push(currentFill); },
    fillText() { fills.push(currentFill); },
    strokeRect() { strokes.push(currentStroke); },
    measureText(s) { return { width: String(s).length * 6 }; },
    drawImage() {},
  };
  return { fills, strokes, ctx };
}

function createHarness(disk) {
  let lastCanvas = null;
  const makeDoc = () => {
    const doc = {
      createElement(tag) {
        if (tag === 'canvas') {
          const tracker = createCanvasTracker();
          lastCanvas = tracker;
          return {
            width: 0,
            height: 0,
            getContext() { return tracker.ctx; },
            toDataURL() { return 'data:image/png;base64,iVBORw0KGgo='; },
          };
        }
        return new MockNode(tag, doc);
      },
      addEventListener() {},
      removeEventListener() {},
      querySelectorAll(sel) { return doc.documentElement.querySelectorAll(sel); },
      querySelector(sel) { return doc.documentElement.querySelector(sel); },
    };
    doc.documentElement = new MockNode('html', doc);
    doc.head = new MockNode('head', doc);
    doc.body = new MockNode('body', doc);
    doc.documentElement.append(doc.head, doc.body);
    return doc;
  };

  const mainDoc = makeDoc();
  const tb = mainDoc.createElement('div');
  tb.className = 'toolbar';
  const tbEnd = mainDoc.createElement('div');
  tbEnd.className = 'end';
  tb.append(tbEnd);
  mainDoc.body.append(tb);

  class MockImage {
    constructor() { this.naturalWidth = 200; this.naturalHeight = 100; }
    async decode() {}
  }

  const mainWin = {
    document: mainDoc,
    Image: MockImage,
    setInterval: () => 1,
    clearInterval: () => {},
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  };

  const pdfDoc = makeDoc();
  const page = pdfDoc.createElement('div');
  page.className = 'page';
  page.dataset.pageNumber = '1';
  page.getBoundingClientRect = () => ({ left: 0, top: 0, right: 600, bottom: 800, width: 600, height: 800 });
  pdfDoc.body.append(page);

  const pdfWin = {
    document: pdfDoc,
    innerWidth: 900,
    innerHeight: 800,
    addEventListener() {},
    removeEventListener() {},
    requestAnimationFrame(fn) { fn(); },
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
    PDFViewerApplication: {
      pdfViewer: {
        getPageView: i => (i === 0 ? {
          div: page,
          viewport: {
            width: 600,
            height: 800,
            scale: 1,
            convertToPdfPoint: (x, y) => [x, 800 - y],
            convertToViewportPoint: (x, y) => [x, 800 - y],
          },
        } : null),
      },
      eventBus: { on() {}, off() {} },
    },
  };

  const reader = {
    _type: 'pdf',
    itemID: 1,
    _item: { libraryID: 1, key: 'PDFTHEME', getFilePathAsync: async () => '/lib/paper.pdf' },
    _iframeWindow: mainWin,
    _initPromise: Promise.resolve(),
    _internalReader: { _primaryView: { _iframeWindow: pdfWin } },
  };

  const ctx = {
    Zotero: {
      DataDirectory: { dir: '/data' },
      getMainWindow: () => mainWin,
      Reader: { _readers: [reader], registerEventListener() {}, unregisterEventListener() {} },
      Utilities: { Internal: { md5Async: async () => 'a'.repeat(32) } },
      logError: e => { throw e; },
    },
    Services: { uuid: { generateUUID: () => ({ toString: () => 'uuid-1234' }) }, prompt: { confirm: () => true } },
    IOUtils: {
      makeDirectory: async () => {},
      exists: async p => disk.has(p),
      stat: async p => ({ size: Buffer.byteLength(disk.get(p) || '') }),
      readUTF8: async p => disk.get(p),
      writeUTF8: async (p, s) => { disk.set(p, s); },
    },
    PathUtils: { join: path.posix.join, filename: path.posix.basename },
    Components: {},
    globalThis: null,
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(extDir, 'images.js'), 'utf8'), ctx);
  const plugin = new ctx.PageImages({ id: 'test-per-image-themes', core });
  return { plugin, reader, mainDoc, pdfDoc, page, getLastCanvas: () => lastCanvas };
}

(async () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jfRkAAAAASUVORK5CYII=';
  const storePath = '/data/page-image-notes/1-PDFTHEME.json';
  const disk = new Map([[storePath, JSON.stringify({
    schema: 1,
    libraryID: 1,
    key: 'PDFTHEME',
    pdfMD5: 'a'.repeat(32),
    images: [
      { id: 'img-legacy-01', pageIndex: 0, rect: [20, 620, 200, 740], data: png, caption: '图一（旧记录）', collapsed: false, deleted: null },
      { id: 'img-custom-02', pageIndex: 0, rect: [240, 620, 420, 740], data: png, caption: '图二（酒红）', theme: 'wine', collapsed: false, deleted: null },
    ],
  })]]);

  // 1. Validate core.validate preserves valid themes (including Zotero highlight colors) and drops invalid ones safely
  const validated = core.validate({
    schema: 1,
    libraryID: 1,
    key: 'PDFTHEME',
    pdfMD5: 'a'.repeat(32),
    images: [
      { id: 'img-valid-1', pageIndex: 0, rect: [10, 10, 100, 100], data: png, caption: 'ok', theme: 'teal', collapsed: false, deleted: null },
      { id: 'img-valid-y', pageIndex: 0, rect: [10, 10, 100, 100], data: png, caption: 'y', theme: 'z-yellow', collapsed: false, deleted: null },
      { id: 'img-valid-m', pageIndex: 0, rect: [10, 10, 100, 100], data: png, caption: 'm', theme: 'z-magenta', collapsed: false, deleted: null },
      { id: 'img-valid-g', pageIndex: 0, rect: [10, 10, 100, 100], data: png, caption: 'g', theme: 'z-gray', collapsed: false, deleted: null },
      { id: 'img-invalid-2', pageIndex: 0, rect: [10, 10, 100, 100], data: png, caption: 'bad', theme: 'neon-invalid', collapsed: false, deleted: null },
    ],
  }, { libraryID: 1, key: 'PDFTHEME' });
  assert.equal(validated.images[0].theme, 'teal');
  assert.equal(validated.images[1].theme, 'z-yellow');
  assert.equal(validated.images[2].theme, 'z-magenta');
  assert.equal(validated.images[3].theme, 'z-gray');
  assert.equal(validated.images[4].theme, undefined);

  // 2. Start plugin and verify panel no longer has global theme section
  let h = createHarness(disk);
  await h.plugin.start();
  let session = h.plugin.sessions.get(h.reader);
  for (let i = 0; i < 20 && !session?.ready; i++) await new Promise(r => setTimeout(r, 5));
  assert.equal(session.ready, true);

  h.plugin.togglePanel(session);
  assert.ok(session.panel);
  assert.equal(session.panel.querySelectorAll('[data-page-images-themes]').length, 0);
  h.plugin.togglePanel(session);

  // 3. Verify CSS variables for all 14 themes, bold Heiti, collapsed height, and independent card themes
  const styleEl = h.pdfDoc.head.children.find(n => n.dataset?.pageImagesStyle === 'true');
  assert.ok(styleEl);
  const allThemeIds = [
    'cobalt', 'teal', 'ink', 'navy', 'indigo', 'wine',
    'z-yellow', 'z-red', 'z-green', 'z-blue', 'z-purple', 'z-magenta', 'z-orange', 'z-gray',
  ];
  for (const id of allThemeIds) {
    assert.ok(styleEl.textContent.includes(`.page-image-card[data-theme="${id}"]`));
  }
  assert.ok(styleEl.textContent.includes('"SimHei"'));
  assert.ok(styleEl.textContent.includes('font:700 12px/1.2'));
  assert.ok(styleEl.textContent.includes('.page-image-card[data-collapsed=true] .page-image-head{height:100%;border-bottom:0}'));
  assert.ok(styleEl.textContent.includes('.page-image-theme-menu'));

  const cards = h.page.querySelectorAll('.page-image-card');
  assert.equal(cards.length, 2);
  const card1 = cards.find(c => c.dataset.imageId === 'img-legacy-01');
  const card2 = cards.find(c => c.dataset.imageId === 'img-custom-02');
  assert.equal(card1.dataset.theme, 'cobalt');
  assert.equal(card2.dataset.theme, 'wine');

  // 4. Open card1's inline head theme picker and switch to Zotero yellow -> card2 stays wine
  const picker1 = card1.querySelector('[data-theme-picker]');
  assert.ok(picker1);
  await picker1.onclick();
  const menu = h.pdfDoc.body.querySelector('[data-page-images-theme-menu]');
  assert.ok(menu, 'theme menu must be mounted on pdfDoc.body so collapsed cards never clip it');
  assert.equal(menu.dataset.imageId, 'img-legacy-01');
  const opts = menu.querySelectorAll('[data-page-images-theme-option]');
  assert.equal(opts.length, 14);
  assert.equal(opts[0].dataset.pageImagesThemeOption, 'z-yellow');
  assert.equal(opts.find(o => o.dataset.pageImagesThemeOption === 'cobalt').getAttribute('aria-pressed'), 'true');

  const yellowOpt = opts.find(o => o.dataset.pageImagesThemeOption === 'z-yellow');
  await yellowOpt.onclick();
  assert.equal(h.pdfDoc.body.querySelectorAll('[data-page-images-theme-menu]').length, 0);
  assert.equal(card1.dataset.theme, 'z-yellow');
  assert.equal(card2.dataset.theme, 'wine');
  assert.equal(session.store.data.images[0].theme, 'z-yellow');
  assert.equal(session.store.data.images[1].theme, 'wine');

  // 5. Export each card -> canvas uses each image's own theme (Zotero yellow & academic wine)
  await h.plugin.exportCard(session, session.store.data.images[0], 200, 140);
  let canvas = h.getLastCanvas();
  assert.ok(canvas.fills.includes('#fffbeb'));
  assert.ok(canvas.fills.includes('#1f2937'));
  assert.ok(canvas.strokes.includes('#e5b800'));

  await h.plugin.exportCard(session, session.store.data.images[1], 200, 140);
  canvas = h.getLastCanvas();
  assert.ok(canvas.fills.includes('#fff1f2'));
  assert.ok(canvas.fills.includes('#4c0519'));
  assert.ok(canvas.strokes.includes('#9f1239'));

  // 6. Double-click preview modal on card2 switches it to teal without touching card1
  h.plugin.preview(session, 'img-custom-02');
  const modal = h.mainDoc.body.querySelector('[data-page-images-preview]');
  assert.ok(modal);
  const previewBtns = modal.querySelectorAll('[data-page-images-preview-theme]');
  assert.equal(previewBtns.length, 14);
  assert.equal(previewBtns.find(b => b.dataset.pageImagesPreviewTheme === 'wine').getAttribute('aria-pressed'), 'true');
  previewBtns.find(b => b.dataset.pageImagesPreviewTheme === 'teal').onclick();
  const saveBtn = modal.querySelectorAll('button').find(b => b.textContent === '保存说明');
  await saveBtn.onclick();
  assert.equal(h.mainDoc.body.querySelectorAll('[data-page-images-preview]').length, 0);
  assert.equal(card1.dataset.theme, 'z-yellow');
  assert.equal(card2.dataset.theme, 'teal');

  await h.plugin.stop();

  // 7. Restart plugin -> restores both independent per-image themes
  h = createHarness(disk);
  await h.plugin.start();
  session = h.plugin.sessions.get(h.reader);
  for (let i = 0; i < 20 && !session?.ready; i++) await new Promise(r => setTimeout(r, 5));
  const restoredCards = h.page.querySelectorAll('.page-image-card');
  assert.equal(restoredCards.find(c => c.dataset.imageId === 'img-legacy-01').dataset.theme, 'z-yellow');
  assert.equal(restoredCards.find(c => c.dataset.imageId === 'img-custom-02').dataset.theme, 'teal');
  await h.plugin.stop();

  console.log('PER_IMAGE_THEME_TESTS_PASSED');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
