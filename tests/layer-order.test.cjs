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
  if (sel === '.page-image-head') return el.classList.contains('page-image-head');
  if (sel === '.page-image-title') return el.classList.contains('page-image-title');
  if (sel === 'img') return el.tagName === 'IMG';
  if (sel === 'button') return el.tagName === 'BUTTON';
  if (sel === '[data-collapse]') return el.dataset.collapse !== undefined;
  if (sel === '[data-theme-picker]') return el.dataset.themePicker !== undefined;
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
    this.clientLeft = 0;
    this.clientTop = 0;
    this.onclick = null;
    this.bubListeners = new Map();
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
  addEventListener(type, fn) {
    if (!this.bubListeners.has(type)) this.bubListeners.set(type, []);
    this.bubListeners.get(type).push(fn);
  }
  removeEventListener(type, fn) {
    const arr = this.bubListeners.get(type);
    if (!arr) return;
    const idx = arr.indexOf(fn);
    if (idx !== -1) arr.splice(idx, 1);
  }
  dispatchEvent(evt) {
    const arr = [...(this.bubListeners.get(evt.type) || [])];
    for (const fn of arr) fn(evt);
  }
  setPointerCapture() {}
  releasePointerCapture() {}
  getBoundingClientRect() { return { left: 0, top: 0, right: 600, bottom: 800, width: 600, height: 800 }; }
}

function makeDoc() {
  const doc = {
    createElement(tag) { return new MockNode(tag, doc); },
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
}

function createHarness(initialImages) {
  const mainDoc = makeDoc();
  const tb = mainDoc.createElement('div');
  tb.className = 'toolbar';
  const tbEnd = mainDoc.createElement('div');
  tbEnd.className = 'end';
  tb.append(tbEnd);
  mainDoc.body.append(tb);

  const mainWin = {
    document: mainDoc,
    setInterval: () => 1,
    clearInterval: () => {},
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  };

  const pdfDoc = makeDoc();
  const page = pdfDoc.createElement('div');
  page.className = 'page';
  page.dataset.pageNumber = '1';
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

  const storePath = '/data/page-image-notes/1-PDFLAYER.json';
  const disk = new Map([[storePath, JSON.stringify({
    schema: 1,
    libraryID: 1,
    key: 'PDFLAYER',
    pdfMD5: 'a'.repeat(32),
    images: initialImages,
  })]]);

  const reader = {
    _type: 'pdf',
    itemID: 1,
    _item: { libraryID: 1, key: 'PDFLAYER', getFilePathAsync: async () => '/lib/paper.pdf' },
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
    Services: { uuid: { generateUUID: () => ({ toString: () => 'uuid-layer' }) }, prompt: { confirm: () => true } },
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
  const plugin = new ctx.PageImages({ id: 'test-layer-order', core });
  return { plugin, reader, pdfWin, page };
}

(async () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jfRkAAAAASUVORK5CYII=';
  // Screen y: dim-1 top=40 (PDF top=760), dim-2 top=90 (PDF top=710), dim-3 top=140 (PDF top=660)
  const makeRecords = () => ([
    { id: 'dim-1-0001', pageIndex: 0, rect: [20, 520, 420, 760], data: png, caption: '维度一', collapsed: false, deleted: null },
    { id: 'dim-2-0002', pageIndex: 0, rect: [20, 470, 480, 710], data: png, caption: '维度二', collapsed: true, deleted: null },
    { id: 'dim-3-0003', pageIndex: 0, rect: [20, 420, 420, 660], data: png, caption: '维度三', collapsed: true, deleted: null },
  ]);

  const zOf = (page, id) => Number(page.querySelectorAll('.page-image-card').find(c => c.dataset.imageId === id).style.zIndex);

  // 1. Screenshot scenario: dim-1 expanded (top), dim-2 collapsed (middle), dim-3 collapsed (bottom)
  let h = createHarness(makeRecords());
  await h.plugin.start();
  let session = h.plugin.sessions.get(h.reader);
  for (let i = 0; i < 20 && !session?.ready; i++) await new Promise(r => setTimeout(r, 5));
  assert.equal(session.ready, true);

  assert.ok(zOf(h.page, 'dim-1-0001') > zOf(h.page, 'dim-3-0003'));
  assert.ok(zOf(h.page, 'dim-3-0003') > zOf(h.page, 'dim-2-0002'));

  // 2. Expand dim-2 (now dim-1 & dim-2 expanded, dim-3 collapsed): dim-2 > dim-1 > dim-3
  await h.plugin.edit(session, 'dim-2-0002', i => { i.collapsed = false; });
  assert.ok(zOf(h.page, 'dim-2-0002') > zOf(h.page, 'dim-1-0001'));
  assert.ok(zOf(h.page, 'dim-1-0001') > zOf(h.page, 'dim-3-0003'));

  // 3. Expand dim-3 (all 3 expanded): bottom-most on top -> dim-3 > dim-2 > dim-1
  await h.plugin.edit(session, 'dim-3-0003', i => { i.collapsed = false; });
  assert.ok(zOf(h.page, 'dim-3-0003') > zOf(h.page, 'dim-2-0002'));
  assert.ok(zOf(h.page, 'dim-2-0002') > zOf(h.page, 'dim-1-0001'));

  // 4. Drag dim-1: elevated to 400 while dragging, then dropped below dim-3 (dy=+200 => top=240) -> dim-1 > dim-3 > dim-2
  const card1 = h.page.querySelectorAll('.page-image-card').find(c => c.dataset.imageId === 'dim-1-0001');
  const head1 = card1.querySelector('.page-image-head');
  h.plugin.drag(session, session.views.get(h.pdfWin), 'dim-1-0001', card1, {
    button: 0, pointerId: 1, clientX: 100, clientY: 50, currentTarget: head1,
    preventDefault() {}, stopPropagation() {},
  }, false);
  assert.equal(card1.style.zIndex, '400');
  head1.dispatchEvent({ type: 'pointermove', clientX: 100, clientY: 250, preventDefault() {}, stopPropagation() {} });
  head1.dispatchEvent({ type: 'pointerup', clientX: 100, clientY: 250, preventDefault() {}, stopPropagation() {} });
  await session.store.queue;
  assert.ok(zOf(h.page, 'dim-1-0001') > zOf(h.page, 'dim-3-0003'));
  assert.ok(zOf(h.page, 'dim-3-0003') > zOf(h.page, 'dim-2-0002'));
  await h.plugin.stop();

  // 5. Reversed storage insertion order -> z-index depends strictly on screen Y, not insertion order
  const reversed = makeRecords().map(r => ({ ...r, collapsed: false })).reverse();
  h = createHarness(reversed);
  await h.plugin.start();
  session = h.plugin.sessions.get(h.reader);
  for (let i = 0; i < 20 && !session?.ready; i++) await new Promise(r => setTimeout(r, 5));
  assert.ok(zOf(h.page, 'dim-3-0003') > zOf(h.page, 'dim-2-0002'));
  assert.ok(zOf(h.page, 'dim-2-0002') > zOf(h.page, 'dim-1-0001'));

  // 6. Export order: per page, top-most card drawn first (bottom), bottom-most drawn last (top)
  const exportSorted = h.plugin.sortRecordsForExport([
    ...reversed,
    { id: 'page2-0001', pageIndex: 1, rect: [20, 500, 300, 700], data: png, caption: 'p2', collapsed: false, deleted: null },
  ]);
  assert.deepEqual(Array.from(exportSorted.map(r => r.id)), ['dim-1-0001', 'dim-2-0002', 'dim-3-0003', 'page2-0001']);
  await h.plugin.stop();

  console.log('LAYER_ORDER_TESTS_PASSED');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
