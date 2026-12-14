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
  if (sel === '[data-page-images-toolbar]') return el.dataset.pageImagesToolbar !== undefined;
  if (sel === '[data-page-images-theme]') return el.dataset.pageImagesTheme !== undefined;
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
  }
  set className(v) { this.classList.set = new Set(String(v || '').split(/\s+/).filter(Boolean)); }
  get className() { return Array.from(this.classList.set).join(' '); }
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
  addEventListener() {}
  removeEventListener() {}
  getBoundingClientRect() { return { left: 0, top: 0, right: 600, bottom: 800, width: 600, height: 800 }; }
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

function createHarness(prefsMap) {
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
  pdfDoc.body.append(page);

  const pdfWin = {
    document: pdfDoc,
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

  const disk = new Map();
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
      Prefs: {
        get(key) { return prefsMap.has(key) ? prefsMap.get(key) : undefined; },
        set(key, val) { prefsMap.set(key, val); },
      },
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
  const plugin = new ctx.PageImages({ id: 'test-themes', core });
  return { plugin, reader, mainDoc, pdfDoc, getLastCanvas: () => lastCanvas };
}

(async () => {
  const prefs = new Map();
  const expected = [
    { id: 'cobalt', label: '深海钴蓝', border: '#2563eb', header: '#eff6ff', text: '#0f172a' },
    { id: 'teal', label: '墨青黛绿', border: '#0f766e', header: '#f0fdfa', text: '#134e4a' },
    { id: 'ink', label: '极简墨黑', border: '#1e293b', header: '#f1f5f9', text: '#09090b' },
    { id: 'navy', label: '藏青深顶栏', border: '#1e3a5f', header: '#1e3a5f', text: '#ffffff' },
    { id: 'indigo', label: '学院靛紫', border: '#4f46e5', header: '#eef2ff', text: '#1e1b4b' },
    { id: 'wine', label: '胭脂酒红', border: '#9f1239', header: '#fff1f2', text: '#4c0519' },
  ];

  // 1. Default theme check (cobalt + bold Heiti + collapsed height rule)
  let h = createHarness(prefs);
  await h.plugin.start();
  let session = h.plugin.sessions.get(h.reader);
  for (let i = 0; i < 20 && !session?.ready; i++) await new Promise(r => setTimeout(r, 5));
  assert.equal(session.ready, true);
  assert.equal(h.plugin.getThemeId(), 'cobalt');

  const styleEl = h.pdfDoc.head.children.find(n => n.dataset?.pageImagesStyle === 'true');
  assert.ok(styleEl, 'PDF view style element must be injected');
  assert.ok(styleEl.textContent.includes('#2563eb'));
  assert.ok(styleEl.textContent.includes('#eff6ff'));
  assert.ok(styleEl.textContent.includes('"SimHei"'));
  assert.ok(styleEl.textContent.includes('font:700 12px/1.2'));
  assert.ok(styleEl.textContent.includes('.page-image-card[data-collapsed=true] .page-image-head{height:100%;border-bottom:0}'));

  // 2. Open panel -> verify all 6 theme buttons exist
  h.plugin.togglePanel(session);
  assert.ok(session.panel);
  const themeBtns = session.panel.querySelectorAll('[data-page-images-theme]');
  assert.equal(themeBtns.length, 6);
  assert.deepEqual(themeBtns.map(b => b.dataset.pageImagesTheme), expected.map(t => t.id));
  assert.equal(session.themeLabel.textContent, '当前：深海钴蓝');

  // 3. Click every theme button -> verify Prefs, live CSS, UI active state, and exportCard canvas colors
  const sampleRecord = {
    caption: '情绪识别对比',
    data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jfRkAAAAASUVORK5CYII=',
  };
  for (const t of expected) {
    const btn = themeBtns.find(b => b.dataset.pageImagesTheme === t.id);
    await btn.onclick();
    assert.equal(prefs.get('extensions.zotero-images.cardTheme'), t.id);
    assert.equal(session.themeLabel.textContent, '当前：' + t.label);
    assert.equal(btn.getAttribute('aria-pressed'), 'true');
    for (const other of themeBtns) {
      if (other !== btn) assert.equal(other.getAttribute('aria-pressed'), 'false');
    }
    assert.ok(styleEl.textContent.includes(`border:2px solid ${t.border}`));
    assert.ok(styleEl.textContent.includes(`background:${t.header}`));
    assert.ok(styleEl.textContent.includes(`color:${t.text}`));

    await h.plugin.exportCard(session, sampleRecord, 200, 140);
    const canvas = h.getLastCanvas();
    assert.ok(canvas.fills.includes(t.header), `exportCard must fill header with ${t.header}`);
    assert.ok(canvas.fills.includes(t.text), `exportCard must fill caption with ${t.text}`);
    assert.ok(canvas.strokes.includes(t.border), `exportCard must stroke border with ${t.border}`);
  }
  await h.plugin.stop();

  // 4. Restart restores last saved theme (wine)
  h = createHarness(prefs);
  await h.plugin.start();
  session = h.plugin.sessions.get(h.reader);
  for (let i = 0; i < 20 && !session?.ready; i++) await new Promise(r => setTimeout(r, 5));
  assert.equal(h.plugin.getThemeId(), 'wine');
  const restoredStyle = h.pdfDoc.head.children.find(n => n.dataset?.pageImagesStyle === 'true');
  assert.ok(restoredStyle.textContent.includes('#9f1239'));
  await h.plugin.stop();

  // 5. Invalid pref safely falls back to cobalt
  prefs.set('extensions.zotero-images.cardTheme', 'nonexistent-theme');
  h = createHarness(prefs);
  await h.plugin.start();
  assert.equal(h.plugin.getThemeId(), 'cobalt');
  await h.plugin.stop();

  console.log('THEME_SWITCHER_TESTS_PASSED');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
