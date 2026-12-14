const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const extDir = path.join(__dirname, '../extension');
const PageImagesComments = require(path.join(extDir, 'comment-images.js'));
const H = PageImagesComments.helpers;

// 1. Magic-byte MIME detection
const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 1]);
const jpgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
const gif87Bytes = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x37, 0x61, 0, 0, 0, 0, 0, 0]);
const gif89Bytes = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0]);
const webpBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50]);
const svgBytes = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
const shortBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

assert.equal(H.detectImageMime(pngBytes), 'image/png');
assert.equal(H.detectImageMime(jpgBytes), 'image/jpeg');
assert.equal(H.detectImageMime(gif87Bytes), 'image/gif');
assert.equal(H.detectImageMime(gif89Bytes), 'image/gif');
assert.equal(H.detectImageMime(webpBytes), 'image/webp');
assert.equal(H.detectImageMime(svgBytes), null);
assert.equal(H.detectImageMime(shortBytes), null);
assert.equal(H.detectImageMime(null), null);

// 2. Comment token parsing, appending, and removal
const commentSample = [
  'Note start',
  '![first](zpi-image:ABCD1234)',
  '<img src="https://evil.example/a.png" alt="remote">',
  '<img src="file:///C:/secret.png" alt="local">',
  '<img alt="legacy" src="zra-image:EFGH5678" width="100%">',
  '![second](zra-image:IJKL9012)',
].join('\n');

const refs = H.parseCommentImageRefs(commentSample);
assert.deepEqual(
  refs.map(r => ({ scheme: r.scheme, key: r.key, alt: r.alt })),
  [
    { scheme: 'zpi-image', key: 'ABCD1234', alt: 'first' },
    { scheme: 'zra-image', key: 'EFGH5678', alt: 'legacy' },
    { scheme: 'zra-image', key: 'IJKL9012', alt: 'second' },
  ]
);

const appended = H.appendImageTokens('Hello\n\n', ['MNOP3456', 'BAD', 'QRST7890']);
assert.equal(appended, 'Hello\n![批注图片](zpi-image:MNOP3456)\n![批注图片](zpi-image:QRST7890)');
assert.equal(H.appendImageTokens('', ['MNOP3456']), '![批注图片](zpi-image:MNOP3456)');

const removed = H.removeImageToken(commentSample, 'EFGH5678', 'zra-image');
assert.ok(!removed.includes('EFGH5678'));
assert.ok(removed.includes('ABCD1234'));
assert.ok(removed.includes('IJKL9012'));
assert.equal(H.removeImageToken('![批注图片](zpi-image:ABCD1234)', 'ABCD1234', 'zpi-image'), '');

// 3. Lightweight DOM mock for full bootstrap -> header -> update -> gallery -> lightbox -> delete -> shutdown
class MockClassList {
  constructor(el) { this.el = el; this.set = new Set(); }
  add(...names) { names.forEach(n => this.set.add(n)); }
  remove(...names) { names.forEach(n => this.set.delete(n)); }
  contains(n) { return this.set.has(n); }
}

function matchSelector(el, sel) {
  if (!el || el.nodeType !== 1) return false;
  sel = sel.trim();
  if (sel === '.preview') return el.classList.contains('preview');
  if (sel === '.preview.read-only') return el.classList.contains('preview') && el.classList.contains('read-only');
  if (sel === '.preview.page-images-drop-target') return el.classList.contains('preview') && el.classList.contains('page-images-drop-target');
  if (sel === '.annotation-popup .preview:not(.read-only)') {
    return el.classList.contains('preview') && !el.classList.contains('read-only') && !!el.closest('.annotation-popup');
  }
  if (sel === '.annotation-popup') return el.classList.contains('annotation-popup');
  if (sel === '.comment') return el.classList.contains('comment');
  if (sel === '.comment .content[id]') {
    return el.classList.contains('content') && el.getAttribute('id') != null && !!el.closest('.comment');
  }
  if (sel === '.content[id]') {
    return el.classList.contains('content') && el.getAttribute('id') != null;
  }
  if (sel === 'header .end') return el.classList.contains('end') && !!el.closest('header');
  if (sel === 'header') return el.tagName === 'HEADER';
  if (sel === '.more') return el.classList.contains('more');
  if (sel === '.page-images-comment-btn') return el.classList.contains('page-images-comment-btn');
  if (sel === '.page-images-comment-btn[data-menu-open]') return el.classList.contains('page-images-comment-btn') && el.dataset.menuOpen !== undefined;
  if (sel === '.page-images-comment-menu') return el.classList.contains('page-images-comment-menu');
  if (sel === '.page-images-comment-lightbox') return el.classList.contains('page-images-comment-lightbox');
  if (sel === '.page-images-comment-thumb') return el.classList.contains('page-images-comment-thumb');
  if (sel === '.page-images-comment-thumb-del') return el.classList.contains('page-images-comment-thumb-del');
  if (sel === '.page-images-drop-target') return el.classList.contains('page-images-drop-target');
  if (sel === ':scope > .page-images-comment-gallery') return el.classList.contains('page-images-comment-gallery');
  if (sel === '[data-page-images-owned]') return el.dataset.pageImagesOwned !== undefined;
  if (sel === '[data-page-images-toolbar]') return el.dataset.pageImagesToolbar !== undefined;
  if (sel === '[data-page-images-preview]') return el.dataset.pageImagesPreview !== undefined;
  if (sel === '.toolbar .end, .toolbar .right') return el.classList.contains('end') || el.classList.contains('right');
  return false;
}

class MockElement {
  constructor(tag, doc) {
    this.nodeType = 1;
    this.tagName = tag.toUpperCase();
    this.ownerDocument = doc;
    this.parentNode = null;
    this.children = [];
    this.attributes = new Map();
    this.dataset = {};
    this.style = {};
    this.listeners = new Map();
    this.classList = new MockClassList(this);
    this._textContent = '';
    this._className = '';
  }
  set className(v) {
    this._className = String(v || '');
    this.classList.set = new Set(this._className.split(/\s+/).filter(Boolean));
  }
  get className() { return Array.from(this.classList.set).join(' '); }
  set id(v) { this.setAttribute('id', v); }
  get id() { return this.getAttribute('id') || ''; }
  set textContent(v) { this._textContent = String(v ?? ''); }
  get textContent() {
    if (this.children.length === 0) return this._textContent;
    return this._textContent + this.children.map(c => c.textContent).join('');
  }
  get firstChild() { return this.children[0] || null; }
  get isConnected() {
    let cur = this;
    while (cur) {
      if (cur === this.ownerDocument.documentElement) return true;
      cur = cur.parentNode;
    }
    return false;
  }
  setAttribute(k, v) {
    this.attributes.set(k, String(v));
    if (k.startsWith('data-')) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      this.dataset[camel] = String(v);
    }
  }
  getAttribute(k) {
    if (k.startsWith('data-')) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      if (camel in this.dataset) return this.dataset[camel];
    }
    return this.attributes.has(k) ? this.attributes.get(k) : null;
  }
  append(...nodes) {
    for (const n of nodes) {
      if (n.parentNode) n.remove();
      n.parentNode = this;
      this.children.push(n);
    }
  }
  insertBefore(newNode, refNode) {
    if (newNode.parentNode) newNode.remove();
    const idx = refNode ? this.children.indexOf(refNode) : -1;
    newNode.parentNode = this;
    if (idx === -1) this.children.push(newNode);
    else this.children.splice(idx, 0, newNode);
  }
  after(newNode) {
    if (!this.parentNode) return;
    if (newNode.parentNode) newNode.remove();
    const idx = this.parentNode.children.indexOf(this);
    newNode.parentNode = this.parentNode;
    this.parentNode.children.splice(idx + 1, 0, newNode);
  }
  remove() {
    if (!this.parentNode) return;
    const idx = this.parentNode.children.indexOf(this);
    if (idx !== -1) this.parentNode.children.splice(idx, 1);
    this.parentNode = null;
  }
  closest(sel) {
    const parts = sel.split(',').map(s => s.trim());
    let cur = this;
    while (cur) {
      if (parts.some(p => matchSelector(cur, p))) return cur;
      cur = cur.parentNode;
    }
    return null;
  }
  querySelectorAll(sel) {
    const parts = sel.split(',').map(s => s.trim());
    const out = [];
    const directOnly = parts.length === 1 && parts[0].startsWith(':scope > ');
    if (directOnly) {
      for (const ch of this.children) {
        if (matchSelector(ch, parts[0])) out.push(ch);
      }
      return out;
    }
    const walk = (node) => {
      for (const ch of node.children) {
        if (parts.some(p => matchSelector(ch, p))) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
  removeEventListener(type, fn) {
    const arr = this.listeners.get(type);
    if (!arr) return;
    const idx = arr.indexOf(fn);
    if (idx !== -1) arr.splice(idx, 1);
  }
  dispatchEvent(evt) {
    evt.target = evt.target || this;
    const arr = [...(this.listeners.get(evt.type) || [])];
    for (const fn of arr) fn(evt);
  }
  getBoundingClientRect() { return { left: 10, top: 20, right: 80, bottom: 44, width: 70, height: 24 }; }
  contains(node) {
    let cur = node;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentNode;
    }
    return false;
  }
}

function createMockDocument() {
  const doc = {
    listeners: new Map(),
    createElement(tag) { return new MockElement(tag, doc); },
    addEventListener(type, fn) {
      if (!doc.listeners.has(type)) doc.listeners.set(type, new Set());
      doc.listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) { doc.listeners.get(type)?.delete(fn); },
    querySelectorAll(sel) { return doc.documentElement.querySelectorAll(sel); },
    querySelector(sel) { return doc.documentElement.querySelector(sel); },
  };
  doc.documentElement = new MockElement('html', doc);
  doc.head = new MockElement('head', doc);
  doc.body = new MockElement('body', doc);
  doc.documentElement.append(doc.head, doc.body);
  return doc;
}

const readerDoc = createMockDocument();
const toolbar = readerDoc.createElement('div');
toolbar.className = 'toolbar';
const toolbarEnd = readerDoc.createElement('div');
toolbarEnd.className = 'end';
toolbar.append(toolbarEnd);

const preview = readerDoc.createElement('div');
preview.className = 'preview';
const header = readerDoc.createElement('header');
const headerEnd = readerDoc.createElement('div');
headerEnd.className = 'end';
const moreBtn = readerDoc.createElement('button');
moreBtn.className = 'more';
headerEnd.append(moreBtn);
header.append(headerEnd);

const commentBox = readerDoc.createElement('div');
commentBox.className = 'comment';
const contentEl = readerDoc.createElement('div');
contentEl.className = 'content';
contentEl.setAttribute('id', 'ANN00001');
contentEl.setAttribute('contenteditable', 'true');
commentBox.append(contentEl);
preview.append(header, commentBox);
readerDoc.body.append(toolbar, preview);

let activeObservers = 0;
let lastObserver = null;
const readerWinListeners = new Map();
const readerWin = {
  document: readerDoc,
  innerWidth: 1200,
  innerHeight: 800,
  Blob: globalThis.Blob,
  addEventListener(type, fn) {
    if (!readerWinListeners.has(type)) readerWinListeners.set(type, new Set());
    readerWinListeners.get(type).add(fn);
  },
  removeEventListener(type, fn) { readerWinListeners.get(type)?.delete(fn); },
  requestAnimationFrame(fn) {
    if (this !== readerWin) {
      throw new TypeError("'requestAnimationFrame' called on an object that does not implement interface Window");
    }
    fn();
  },
  clearTimeout() {},
  setTimeout() { return 1; },
  MutationObserver: class {
    constructor(cb) { this.cb = cb; lastObserver = this; }
    observe() { activeObservers++; }
    disconnect() { activeObservers--; }
  },
};
readerDoc.defaultView = readerWin;

let nextItemSeq = 1;
const itemsById = new Map();
const itemsByKey = new Map();
const notesList = [];

function makeKey() {
  const s = String(nextItemSeq++).padStart(4, '0');
  return 'KEY0' + s;
}

class MockZoteroItem {
  constructor(type) {
    this._type = type;
    this.id = nextItemSeq * 100 + 1;
    this.key = makeKey();
    this.libraryID = 1;
    this.parentID = null;
    this.deleted = false;
    this.tags = new Set();
    this.noteHtml = '';
    this.annotationComment = '';
    this.attachmentContentType = '';
  }
  isNote() { return this._type === 'note'; }
  isAnnotation() { return this._type === 'annotation'; }
  isEmbeddedImageAttachment() { return this._type === 'embedded-image'; }
  isEditable() { return true; }
  addTag(tag) { this.tags.add(tag); }
  hasTag(tag) { return this.tags.has(tag); }
  setNote(html) { this.noteHtml = html; }
  getNote() { return this.noteHtml; }
  async saveTx() {
    itemsById.set(this.id, this);
    itemsByKey.set(`${this.libraryID}:${this.key}`, this);
    if (this._type === 'note' && !notesList.includes(this)) notesList.push(this);
  }
  async getFilePathAsync() { return `/mock-storage/${this.key}/image.png`; }
  async fileExists() { return true; }
}

const pdfItem = new MockZoteroItem('attachment');
pdfItem.key = 'PDFITEM1';
pdfItem.parentID = 999;
itemsById.set(pdfItem.id, pdfItem);
itemsByKey.set(`1:${pdfItem.key}`, pdfItem);

const annItem = new MockZoteroItem('annotation');
annItem.key = 'ANN00001';
annItem.parentID = pdfItem.id;
itemsById.set(annItem.id, annItem);
itemsByKey.set(`1:${annItem.key}`, annItem);

const foreignNote = new MockZoteroItem('note');
foreignNote.key = 'FOREIGNN';
foreignNote.addTag('page-images-comment-assets:OTHERPDF');
itemsById.set(foreignNote.id, foreignNote);
itemsByKey.set(`1:${foreignNote.key}`, foreignNote);

const foreignImage = new MockZoteroItem('embedded-image');
foreignImage.key = 'FORGNIMG';
foreignImage.parentID = foreignNote.id;
foreignImage.attachmentContentType = 'image/png';
itemsById.set(foreignImage.id, foreignImage);
itemsByKey.set(`1:${foreignImage.key}`, foreignImage);

const richNote = new MockZoteroItem('note');
richNote.key = 'RICHNOTE';
richNote.addTag(`rich-annotation-assets:${pdfItem.key}`);
itemsById.set(richNote.id, richNote);
itemsByKey.set(`1:${richNote.key}`, richNote);

const richImage = new MockZoteroItem('embedded-image');
richImage.key = 'RICHIMG1';
richImage.parentID = richNote.id;
richImage.attachmentContentType = 'image/png';
itemsById.set(richImage.id, richImage);
itemsByKey.set(`1:${richImage.key}`, richImage);

const managedAnnotations = new Map([
  ['ANN00001', { id: 'ANN00001', comment: '' }],
]);

const reader = {
  _type: 'pdf',
  _item: pdfItem,
  itemID: pdfItem.id,
  _iframeWindow: readerWin,
  _initPromise: Promise.resolve(),
  _internalReader: {
    _annotationManager: {
      _getAnnotationByID: id => managedAnnotations.get(id),
      updateAnnotations: updates => {
        for (const u of updates) {
          const rec = managedAnnotations.get(u.id);
          if (rec) rec.comment = u.comment;
          annItem.annotationComment = u.comment;
        }
      },
    },
  },
};

let currentWin = null;
const registeredListeners = [];
let intervals = new Map();
let nextTimerId = 1;
const hostSetInterval = (fn, ms) => { const id = nextTimerId++; intervals.set(id, { cleared: false }); return id; };
const hostClearInterval = (id) => { const r = intervals.get(id); if (r) r.cleared = true; };

const scope = {
  Zotero: {
    initializationPromise: Promise.resolve(),
    DataDirectory: { dir: '/zotero-data' },
    getMainWindow: () => currentWin,
    Reader: {
      _readers: [reader],
      registerEventListener: (type, fn, id) => registeredListeners.push({ type, fn, id }),
      unregisterEventListener: (type, fn) => {
        for (let i = registeredListeners.length - 1; i >= 0; i--) {
          if (registeredListeners[i].type === type && registeredListeners[i].fn === fn) registeredListeners.splice(i, 1);
        }
      },
    },
    Items: {
      get: id => itemsById.get(id) || null,
      getAsync: async ids => Array.isArray(ids)
        ? ids.map(id => itemsById.get(id)).filter(Boolean)
        : (itemsById.get(ids) || null),
      getByLibraryAndKey: (libId, key) => itemsByKey.get(`${libId}:${key}`) || null,
    },
    Libraries: { get: () => ({ filesEditable: true }) },
    Search: class {
      constructor({ libraryID }) { this.libraryID = libraryID; this.tag = null; }
      addCondition(field, op, val) { if (field === 'tag' && op === 'is') this.tag = val; }
      async search() {
        return notesList.filter(n => n.libraryID === this.libraryID && n.hasTag(this.tag)).map(n => n.id);
      }
    },
    Attachments: {
      importEmbeddedImage: async ({ blob, parentItemID }) => {
        assert.ok(blob && blob.size > 0);
        const img = new MockZoteroItem('embedded-image');
        img.parentID = parentItemID;
        img.attachmentContentType = blob.type;
        await img.saveTx();
        return img;
      },
    },
    File: {
      generateDataURI: async (file, contentType) => `data:${contentType};base64,MOCKDATA_${path.posix.basename(path.posix.dirname(file))}`,
    },
    Item: MockZoteroItem,
    Utilities: { Internal: { md5Async: async () => 'a'.repeat(32) } },
    logError: e => { throw e; },
  },
  Services: {
    scriptloader: {
      loadSubScript: (uri, targetScope) => {
        const file = uri.replace('root:///', '');
        if (file === 'pdf-lib.js') { targetScope.PageImagesPDFLib = {}; return; }
        if (!vm.isContext(targetScope)) {
          targetScope.setInterval = targetScope.setInterval || hostSetInterval;
          targetScope.clearInterval = targetScope.clearInterval || hostClearInterval;
          targetScope.Blob = globalThis.Blob;
          vm.createContext(targetScope);
        }
        vm.runInContext(fs.readFileSync(path.join(extDir, file), 'utf8'), targetScope);
      },
    },
    prompt: { confirm: () => true },
  },
  ChromeUtils: {},
  Components: { utils: { cloneInto: v => v } },
  IOUtils: { makeDirectory: async () => {} },
  PathUtils: { join: (...parts) => path.posix.join(...parts), filename: p => path.posix.basename(p) },
  setInterval: hostSetInterval,
  clearInterval: hostClearInterval,
  Blob: globalThis.Blob,
  globalThis: null,
};
scope.globalThis = scope;
vm.createContext(scope);
vm.runInContext(fs.readFileSync(path.join(extDir, 'bootstrap.js'), 'utf8'), scope);

(async () => {
  // Cold startup with null main window
  await scope.startup({ id: 'zotero-images@guozhongyuan-cufe.github.io', version: '1.0.0', rootURI: 'root:///' });
  assert.equal(registeredListeners.some(l => l.type === 'renderToolbar'), true);
  assert.equal(registeredListeners.some(l => l.type === 'renderSidebarAnnotationHeader'), true);
  assert.equal(activeObservers, 1);

  const mockMainWin = { closed: false, Blob: globalThis.Blob, setInterval: hostSetInterval, clearInterval: hostClearInterval, browsingContext: {} };
  currentWin = mockMainWin;
  scope.onMainWindowLoad({ window: mockMainWin });

  const comments = scope.PageImagesPlugin.comments;
  assert.ok(comments);

  // Trigger renderSidebarAnnotationHeader
  const headerListener = registeredListeners.find(l => l.type === 'renderSidebarAnnotationHeader').fn;
  headerListener({
    reader,
    doc: readerDoc,
    params: { annotation: { id: 'ANN00001', type: 'highlight', readOnly: false } },
    append: el => headerEnd.insertBefore(el, moreBtn),
  });
  assert.equal(headerEnd.querySelectorAll('.page-images-comment-btn').length, 1);

  // Concurrent imports serialize and share a single resource note
  const [k1, k2] = await Promise.all([
    comments.importBytes(pdfItem, 'ANN00001', pngBytes),
    comments.importBytes(pdfItem, 'ANN00001', jpgBytes),
  ]);
  const ownNotes = notesList.filter(n => n.hasTag(`page-images-comment-assets:${pdfItem.key}`));
  assert.equal(ownNotes.length, 1);
  assert.ok(ownNotes[0].getNote().includes(k1));
  assert.ok(ownNotes[0].getNote().includes(k2));

  // Security boundary: foreign note rejected, zotero-rich-annotation note accepted
  await assert.rejects(comments.resolveImage(pdfItem, 'FORGNIMG', 'zpi-image'), /资源笔记/);
  const richUri = await comments.resolveImage(pdfItem, 'RICHIMG1', 'zra-image');
  assert.ok(richUri.startsWith('data:image/png;base64,'));

  // Insert via insertFromBytesList -> updates annotation comment -> renders gallery
  await comments.insertFromBytesList(reader, 'ANN00001', [webpBytes]);
  const savedComment = managedAnnotations.get('ANN00001').comment;
  const savedRefs = H.parseCommentImageRefs(savedComment);
  assert.equal(savedRefs.length, 1);
  assert.equal(savedRefs[0].scheme, 'zpi-image');

  await new Promise(r => setTimeout(r, 15));
  const gallery = preview.querySelector(':scope > .page-images-comment-gallery');
  assert.ok(gallery);
  const imgEl = gallery.querySelectorAll('.page-images-comment-thumb')[0].children[0];
  assert.ok(imgEl.src.startsWith('data:image/webp;base64,'));

  // Regression test: clicking annotation repeatedly re-creates .annotation-popup;
  // MutationObserver -> scheduleSync must inject button and hydrate gallery every time
  function createPopupFor(annId) {
    const popup = readerDoc.createElement('div');
    popup.className = 'annotation-popup';
    const pPreview = readerDoc.createElement('div');
    pPreview.className = 'preview';
    const pHeader = readerDoc.createElement('header');
    const pEnd = readerDoc.createElement('div');
    pEnd.className = 'end';
    const pMore = readerDoc.createElement('button');
    pMore.className = 'more';
    pEnd.append(pMore);
    pHeader.append(pEnd);
    const pComment = readerDoc.createElement('div');
    pComment.className = 'comment';
    const pContent = readerDoc.createElement('div');
    pContent.className = 'content';
    pContent.setAttribute('id', annId);
    pContent.setAttribute('contenteditable', 'true');
    pComment.append(pContent);
    pPreview.append(pHeader, pComment);
    popup.append(pPreview);
    return { popup, pPreview, pEnd };
  }

  for (let clickRound = 1; clickRound <= 2; clickRound++) {
    const { popup, pPreview, pEnd } = createPopupFor('ANN00001');
    readerDoc.body.append(popup);
    assert.ok(lastObserver);
    lastObserver.cb([{ target: readerDoc.body }]);
    await new Promise(r => setTimeout(r, 15));
    assert.equal(pEnd.querySelectorAll('.page-images-comment-btn').length, 1);
    const pGallery = pPreview.querySelector(':scope > .page-images-comment-gallery');
    assert.ok(pGallery, `popup gallery missing on click round ${clickRound}`);
    const pImg = pGallery.querySelectorAll('.page-images-comment-thumb')[0].children[0];
    assert.ok(pImg.src.startsWith('data:image/webp;base64,'));
    popup.remove();
  }

  // Lightbox open & Escape close
  comments.openLightbox(readerDoc, imgEl.src, '批注图片');
  const lb = readerDoc.querySelector('.page-images-comment-lightbox');
  assert.ok(lb);
  lb.dispatchEvent({ type: 'keydown', key: 'Escape', stopPropagation() {} });
  assert.equal(readerDoc.querySelector('.page-images-comment-lightbox'), null);

  // Delete image token from comment -> gallery removed
  await comments.removeCommentImage(reader, pdfItem, 'ANN00001', savedRefs[0]);
  assert.equal(managedAnnotations.get('ANN00001').comment, '');
  assert.equal(preview.querySelector(':scope > .page-images-comment-gallery'), null);

  // Shutdown cleans up all listeners, observers, nodes, styles
  await scope.shutdown();
  assert.equal(registeredListeners.length, 0);
  assert.equal(activeObservers, 0);
  assert.equal([...readerWinListeners.values()].every(s => s.size === 0), true);
  assert.equal(readerDoc.querySelectorAll('[data-page-images-owned]').length, 0);
  assert.equal(readerDoc.querySelectorAll('[data-page-images-toolbar]').length, 0);

  console.log('ALL_COMMENT_IMAGE_TESTS_PASSED');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
