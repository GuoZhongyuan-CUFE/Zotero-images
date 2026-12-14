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
  if (sel === '.page-image-resize') return el.classList.contains('page-image-resize');
  if (sel === '.page-image-title') return el.classList.contains('page-image-title');
  if (sel === '.page-image-content') return el.classList.contains('page-image-content');
  if (sel === 'button') return el.tagName === 'BUTTON';
  if (sel === 'img') return el.tagName === 'IMG';
  if (sel === '[data-collapse]') return el.dataset.collapse !== undefined;
  if (sel === '[data-page-images-toolbar]') return el.dataset.pageImagesToolbar !== undefined;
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
    this.style = {};
    this.classList = new MockClassList();
    this.capListeners = new Map();
    this.bubListeners = new Map();
    this.textContent = '';
    this.clientLeft = 0;
    this.clientTop = 0;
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
  closest(sel) {
    const parts = sel.split(',').map(s => s.trim());
    let c = this;
    while (c) {
      if (parts.some(p => matchSel(c, p))) return c;
      c = c.parentNode;
    }
    return null;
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
  addEventListener(type, fn, opts) {
    const capture = opts === true || opts?.capture === true;
    const map = capture ? this.capListeners : this.bubListeners;
    if (!map.has(type)) map.set(type, []);
    map.get(type).push(fn);
  }
  removeEventListener(type, fn, opts) {
    const capture = opts === true || opts?.capture === true;
    const map = capture ? this.capListeners : this.bubListeners;
    const arr = map.get(type);
    if (!arr) return;
    const idx = arr.indexOf(fn);
    if (idx !== -1) arr.splice(idx, 1);
  }
  setPointerCapture() {}
  releasePointerCapture() {}
  getBoundingClientRect() { return { left: 0, top: 0, right: 600, bottom: 800, width: 600, height: 800 }; }
}

function createEvent(type, props = {}) {
  const evt = {
    type,
    button: 0,
    pointerId: 1,
    pointerType: 'mouse',
    clientX: 0,
    clientY: 0,
    defaultPrevented: false,
    propagationStopped: false,
    preventDefault() { evt.defaultPrevented = true; },
    stopPropagation() { evt.propagationStopped = true; },
    ...props,
  };
  return evt;
}

function createDoc() {
  const doc = {
    capListeners: new Map(),
    bubListeners: new Map(),
    createElement(tag) { return new MockNode(tag, doc); },
    addEventListener(type, fn, opts) {
      const capture = opts === true || opts?.capture === true;
      const map = capture ? doc.capListeners : doc.bubListeners;
      if (!map.has(type)) map.set(type, []);
      map.get(type).push(fn);
    },
    removeEventListener(type, fn, opts) {
      const capture = opts === true || opts?.capture === true;
      const map = capture ? doc.capListeners : doc.bubListeners;
      const arr = map.get(type);
      if (!arr) return;
      const idx = arr.indexOf(fn);
      if (idx !== -1) arr.splice(idx, 1);
    },
    querySelectorAll(sel) { return doc.documentElement.querySelectorAll(sel); },
    querySelector(sel) { return doc.documentElement.querySelector(sel); },
  };
  doc.documentElement = new MockNode('html', doc);
  doc.head = new MockNode('head', doc);
  doc.body = new MockNode('body', doc);
  doc.documentElement.append(doc.head, doc.body);
  return doc;
}

const mainDoc = createDoc();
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

const pdfDoc = createDoc();
const page = pdfDoc.createElement('div');
page.className = 'page';
page.dataset.pageNumber = '1';
pdfDoc.body.append(page);

let selectionRanges = [];
const pdfWin = {
  document: pdfDoc,
  innerHeight: 800,
  capListeners: new Map(),
  bubListeners: new Map(),
  addEventListener(type, fn, opts) {
    const capture = opts === true || opts?.capture === true;
    const map = capture ? pdfWin.capListeners : pdfWin.bubListeners;
    if (!map.has(type)) map.set(type, []);
    map.get(type).push(fn);
  },
  removeEventListener(type, fn, opts) {
    const capture = opts === true || opts?.capture === true;
    const map = capture ? pdfWin.capListeners : pdfWin.bubListeners;
    const arr = map.get(type);
    if (!arr) return;
    const idx = arr.indexOf(fn);
    if (idx !== -1) arr.splice(idx, 1);
  },
  requestAnimationFrame(fn) { fn(); },
  setTimeout: globalThis.setTimeout.bind(globalThis),
  clearTimeout: globalThis.clearTimeout.bind(globalThis),
  getSelection() {
    return {
      removeAllRanges() { selectionRanges = []; },
    };
  },
};

function dispatchDom(target, evt) {
  evt.target = target;
  const pathNodes = [];
  let c = target;
  while (c) { pathNodes.push(c); c = c.parentNode; }
  const chain = [pdfWin, pdfDoc, ...pathNodes.reverse()];
  for (const node of chain) {
    if (evt.propagationStopped) break;
    evt.currentTarget = node;
    const arr = [...(node.capListeners?.get(evt.type) || [])];
    for (const fn of arr) fn(evt);
  }
  for (const node of [...chain].reverse()) {
    if (evt.propagationStopped) break;
    evt.currentTarget = node;
    const arr = [...(node.bubListeners?.get(evt.type) || [])];
    for (const fn of arr) fn(evt);
  }
  return evt;
}

// Simulate Zotero 10.0.10 pdf_view_PDFView listeners registered on pdfWin BEFORE plugin attaches
let textSelected = false;
const nativeView = {
  _iframeWindow: pdfWin,
  _pointerDownTriggered: false,
  action: null,
  pointerDownPosition: null,
  _pointerDownTap: null,
  _clearPointerAction() {
    this.action = null;
    this.pointerDownPosition = null;
    this._pointerDownTriggered = false;
    this._pointerDownTap = null;
  },
};

pdfWin.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') return;
  if (nativeView._pointerDownTriggered) return;
  nativeView._pointerDownTriggered = true;
}, true);

pdfWin.addEventListener('mousedown', e => {
  if (nativeView._pointerDownTriggered) return;
  nativeView._pointerDownTriggered = true;
  nativeView.action = { type: 'select' };
  nativeView.pointerDownPosition = { x: e.clientX, y: e.clientY };
}, true);

pdfWin.addEventListener('pointermove', () => {
  if (nativeView.action?.type === 'select') {
    textSelected = true;
    selectionRanges = ['text-range'];
  }
});

pdfWin.addEventListener('pointerup', () => {
  nativeView._clearPointerAction();
});

const viewport = {
  width: 600,
  height: 800,
  scale: 1,
  convertToPdfPoint: (x, y) => [x, 800 - y],
  convertToViewportPoint: (x, y) => [x, 800 - y],
};
const pv = { div: page, viewport };
pdfWin.PDFViewerApplication = {
  pdfViewer: { getPageView: i => (i === 0 ? pv : null) },
  eventBus: { on() {}, off() {} },
};

const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jfRkAAAAASUVORK5CYII=';
const storeFile = JSON.stringify({
  schema: 1,
  libraryID: 1,
  key: 'PDF00001',
  pdfMD5: 'a'.repeat(32),
  images: [{
    id: 'img-drag-test',
    pageIndex: 0,
    rect: [50, 600, 250, 750],
    data: png,
    caption: '图 1',
    collapsed: false,
    deleted: null,
  }],
});
const disk = new Map([['/data/page-image-notes/1-PDF00001.json', storeFile]]);

const reader = {
  _type: 'pdf',
  itemID: 1,
  _item: { libraryID: 1, key: 'PDF00001', getFilePathAsync: async () => '/lib/paper.pdf' },
  _iframeWindow: mainWin,
  _initPromise: Promise.resolve(),
  _internalReader: { _primaryView: nativeView },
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
const plugin = new ctx.PageImages({ id: 'test', core });

(async () => {
  await plugin.start();
  const session = plugin.sessions.get(reader);
  for (let i = 0; i < 20 && !session?.ready; i++) await new Promise(r => setTimeout(r, 5));
  assert.equal(session.ready, true);

  const card = page.querySelector('.page-image-card');
  const head = card.querySelector('.page-image-head');
  assert.ok(card && head);

  // 1. Simulate dragging the card header with a real mouse sequence:
  //    pointerdown -> mousedown -> pointermove (on head) -> pointerup (on head) -> follow-up pointermove (on page)
  dispatchDom(head, createEvent('pointerdown', { pointerType: 'mouse', clientX: 100, clientY: 100 }));
  assert.equal(card.dataset.dragging, 'true');
  assert.equal(pdfDoc.documentElement.classList.contains('page-images-dragging'), true);

  const md = dispatchDom(head, createEvent('mousedown', { clientX: 100, clientY: 100 }));
  assert.equal(md.defaultPrevented, true);
  assert.equal(nativeView.action, null, 'Zotero mousedown must NOT start text selection');

  dispatchDom(head, createEvent('pointermove', { clientX: 160, clientY: 140 }));
  dispatchDom(head, createEvent('pointerup', { clientX: 160, clientY: 140 }));
  await session.store.queue;

  assert.equal(card.dataset.dragging, 'false');
  assert.equal(pdfDoc.documentElement.classList.contains('page-images-dragging'), false);
  assert.equal(nativeView.action, null);
  assert.equal(nativeView._pointerDownTriggered, false);

  // Move mouse over the PDF page after drag finishes: must NOT select text behind card
  dispatchDom(page, createEvent('pointermove', { clientX: 300, clientY: 300 }));
  assert.equal(textSelected, false);
  assert.equal(selectionRanges.length, 0);

  // Verify card coordinates actually updated
  assert.deepEqual(Array.from(session.store.data.images[0].rect), [110, 560, 310, 710]);

  // 2. Verify clicking fold button works cleanly without triggering Zotero selection
  const foldBtn = card.querySelector('[data-collapse]');
  dispatchDom(foldBtn, createEvent('pointerdown', { pointerType: 'mouse', clientX: 200, clientY: 60 }));
  dispatchDom(foldBtn, createEvent('mousedown', { clientX: 200, clientY: 60 }));
  dispatchDom(foldBtn, createEvent('pointerup', { clientX: 200, clientY: 60 }));
  await new Promise(r => setTimeout(r, 10));
  assert.equal(nativeView.action, null);
  assert.equal(nativeView._pointerDownTriggered, false);

  // 3. Verify normal PDF text selection outside card still works normally
  dispatchDom(page, createEvent('pointerdown', { pointerType: 'mouse', clientX: 400, clientY: 400 }));
  dispatchDom(page, createEvent('mousedown', { clientX: 400, clientY: 400 }));
  assert.equal(nativeView.action?.type, 'select');
  dispatchDom(page, createEvent('pointermove', { clientX: 450, clientY: 400 }));
  assert.equal(textSelected, true);
  dispatchDom(page, createEvent('pointerup', { clientX: 450, clientY: 400 }));
  assert.equal(nativeView.action, null);

  await plugin.stop();
  console.log('DRAG_SELECTION_REGRESSION_PASSED');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
