/* Comment image insertion, Zotero-native asset storage, and gallery preview. */
var PageImagesComments = (() => {
  const MAX_BYTES = 20 * 1024 * 1024;
  const ASSET_KEY_RE = /^[A-Z0-9]{8}$/;
  const TAG_OWN = 'page-images-comment-assets:';
  const TAG_RICH = 'rich-annotation-assets:';
  const MD_TOKEN_RE = /!\[([^\]]*)\]\((zpi-image|zra-image):([A-Z0-9]{8})\)/g;
  const IMG_TOKEN_RE = /<img\b([^>]*?)\bsrc=["'](zpi-image|zra-image):([A-Z0-9]{8})["']([^>]*)>/gi;

  function detectImageMime(bytes) {
    if (!bytes || bytes.length < 12) return null;
    if (
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
    ) {
      return 'image/png';
    }
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return 'image/jpeg';
    }
    if (
      bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38 &&
      (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61
    ) {
      return 'image/gif';
    }
    if (
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    ) {
      return 'image/webp';
    }
    return null;
  }

  function extractAttr(attrs, name) {
    const m = new RegExp(`\\b${name}=["']([^"']*)["']`, 'i').exec(attrs || '');
    return m ? m[1] : '';
  }

  function parseCommentImageRefs(comment) {
    const text = typeof comment === 'string' ? comment : '';
    if (!text) return [];
    const matches = [];
    for (const m of text.matchAll(MD_TOKEN_RE)) {
      matches.push({ index: m.index, scheme: m[2], key: m[3], alt: m[1] || '批注图片', raw: m[0] });
    }
    for (const m of text.matchAll(IMG_TOKEN_RE)) {
      const attrs = `${m[1] || ''} ${m[4] || ''}`;
      matches.push({ index: m.index, scheme: m[2], key: m[3], alt: extractAttr(attrs, 'alt') || '批注图片', raw: m[0] });
    }
    matches.sort((a, b) => a.index - b.index);
    return matches.map(({ scheme, key, alt, raw }) => ({ scheme, key, alt, raw }));
  }

  function appendImageTokens(comment, keys) {
    const valid = (keys || []).filter(k => ASSET_KEY_RE.test(k));
    if (!valid.length) return typeof comment === 'string' ? comment : '';
    const tokens = valid.map(k => `![批注图片](zpi-image:${k})`).join('\n');
    const base = typeof comment === 'string' ? comment.replace(/[\r\n]+$/, '') : '';
    return base ? `${base}\n${tokens}` : tokens;
  }

  function removeImageToken(comment, key, scheme) {
    const text = typeof comment === 'string' ? comment : '';
    if (!text || !ASSET_KEY_RE.test(key)) return text;
    const refs = parseCommentImageRefs(text);
    const target = refs.find(r => r.key === key && (!scheme || r.scheme === scheme));
    if (!target) return text;
    const idx = text.indexOf(target.raw);
    if (idx === -1) return text;
    const next = text.slice(0, idx) + text.slice(idx + target.raw.length);
    return next.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  const helpers = {
    MAX_BYTES,
    ASSET_KEY_RE,
    detectImageMime,
    parseCommentImageRefs,
    appendImageTokens,
    removeImageToken,
  };

  class PageImagesComments {
    constructor(config = {}) {
      this.id = config.id;
      this.getWindow = config.getWindow || (() => Zotero.getMainWindow());
      this.notify = config.notify || (() => {});
      this.pdfStates = new Map();
      this.uriCache = new Map();
      this.readers = new Map();
      this.nodes = new Set();
      this.active = false;
      this.onAnnotationHeader = this.onAnnotationHeader.bind(this);
    }

    start() {
      this.active = true;
      Zotero.Reader.registerEventListener('renderSidebarAnnotationHeader', this.onAnnotationHeader, this.id);
      this.scan();
    }

    stop() {
      this.active = false;
      try {
        Zotero.Reader.unregisterEventListener('renderSidebarAnnotationHeader', this.onAnnotationHeader);
      } catch (_) {}
      for (const rState of this.readers.values()) this.detachReader(rState);
      this.readers.clear();
      for (const node of this.nodes) {
        try { node.remove(); } catch (_) {}
      }
      this.nodes.clear();
      this.uriCache.clear();
      this.pdfStates.clear();
    }

    scan() {
      if (!this.active) return;
      const list = Zotero.Reader?._readers || [];
      for (const reader of list) {
        try {
          if (reader._type !== 'pdf') continue;
          const win = reader._iframeWindow;
          if (!win?.document?.body) continue;
          let rState = this.readers.get(reader);
          if (!rState || rState.doc !== win.document) {
            if (rState) this.detachReader(rState);
            rState = this.hookReader(reader);
          }
          if (rState) this.scheduleSync(rState);
        } catch (err) { Zotero.logError(err); }
      }
      for (const [reader, rState] of this.readers) {
        if (!list.includes(reader)) {
          this.detachReader(rState);
          this.readers.delete(reader);
        }
      }
    }

    getPdfItem(reader) {
      return reader?._item || (reader?.itemID != null ? Zotero.Items.get(reader.itemID) : null);
    }

    getPdfState(pdfItem) {
      const token = `${pdfItem.libraryID}:${pdfItem.key}`;
      let state = this.pdfStates.get(token);
      if (!state) {
        state = { resourcePromise: null, writing: Promise.resolve() };
        this.pdfStates.set(token, state);
      }
      return state;
    }

    async findResourceNote(pdfItem, tag) {
      const search = new Zotero.Search({ libraryID: pdfItem.libraryID });
      search.addCondition('tag', 'is', tag);
      const ids = await search.search();
      if (!ids?.length) return null;
      const items = Zotero.Items.getAsync
        ? await Zotero.Items.getAsync(ids)
        : ids.map(id => Zotero.Items.get(id)).filter(Boolean);
      return items.find(item => item && !item.deleted && item.isNote()) || null;
    }

    async ensureResourceNote(pdfItem) {
      const state = this.getPdfState(pdfItem);
      if (!state.resourcePromise) {
        state.resourcePromise = (async () => {
          const tag = TAG_OWN + pdfItem.key;
          const existing = await this.findResourceNote(pdfItem, tag);
          if (existing) return existing;
          if (!pdfItem.isEditable()) throw new Error('当前文献库只读，无法保存批注图片');
          const note = new Zotero.Item('note');
          note.libraryID = pdfItem.libraryID;
          if (pdfItem.parentID) note.parentID = pdfItem.parentID;
          note.setNote(`<div data-schema-version="9"><p>Page Images 批注图片资源 · ${pdfItem.key}</p></div>`);
          note.addTag(tag, 1);
          await note.saveTx();
          return note;
        })().catch(err => {
          state.resourcePromise = null;
          throw err;
        });
      }
      return state.resourcePromise;
    }

    verifyAnnotation(pdfItem, annotationKey, requireEditable = false) {
      if (!ASSET_KEY_RE.test(annotationKey || '')) throw new Error('批注标识无效');
      const item = Zotero.Items.getByLibraryAndKey(pdfItem.libraryID, annotationKey);
      if (!item || item.deleted || !item.isAnnotation() || item.parentID !== pdfItem.id) {
        throw new Error('批注不属于当前 PDF 或已删除');
      }
      if (requireEditable) {
        if (!item.isEditable()) throw new Error('当前批注为只读状态');
        const lib = Zotero.Libraries?.get?.(pdfItem.libraryID);
        if (lib && lib.filesEditable === false) throw new Error('当前文献库不允许修改附件文件');
      }
      return item;
    }

    async blobToBytes(blob) {
      if (!blob || blob.size <= 0 || blob.size > MAX_BYTES) {
        throw new Error('图片大小须在 1 B 到 20 MB 之间');
      }
      let buffer = await blob.arrayBuffer();
      const win = this.getWindow();
      if (typeof Components !== 'undefined' && Components?.utils?.cloneInto && win) {
        try { buffer = Components.utils.cloneInto(buffer, win); } catch (_) {}
      }
      return new Uint8Array(buffer);
    }

    async importBytes(pdfItem, annotationKey, bytes) {
      if (!pdfItem || !ASSET_KEY_RE.test(pdfItem.key || '')) throw new Error('PDF 附件无效');
      this.verifyAnnotation(pdfItem, annotationKey, true);
      if (!bytes || bytes.byteLength <= 0 || bytes.byteLength > MAX_BYTES) {
        throw new Error('图片大小须在 1 B 到 20 MB 之间');
      }
      const mime = detectImageMime(bytes);
      if (!mime) throw new Error('仅支持 PNG、JPEG、GIF 或 WebP 图片');
      const state = this.getPdfState(pdfItem);
      const op = state.writing.catch(() => {}).then(async () => {
        const note = await this.ensureResourceNote(pdfItem);
        const win = this.getWindow();
        const BlobCtor = win?.Blob || globalThis.Blob;
        const hostBlob = new BlobCtor([bytes], { type: mime });
        const image = await Zotero.Attachments.importEmbeddedImage({ blob: hostBlob, parentItemID: note.id });
        if (!image || !ASSET_KEY_RE.test(image.key || '')) throw new Error('保存批注图片附件失败');
        const html = typeof note.getNote === 'function' ? note.getNote() : '';
        const entry = `<p><img data-attachment-key="${image.key}" alt="批注图片"></p>`;
        const nextHtml = /<\/div>\s*$/i.test(html)
          ? html.replace(/<\/div>\s*$/i, `${entry}</div>`)
          : `<div data-schema-version="9">${html}${entry}</div>`;
        note.setNote(nextHtml);
        await note.saveTx();
        return image.key;
      });
      state.writing = op;
      return op;
    }

    async resolveImage(pdfItem, key, scheme = 'zpi-image') {
      if (!pdfItem || !ASSET_KEY_RE.test(key || '')) throw new Error('图片标识无效');
      const cacheKey = `${pdfItem.libraryID}:${key}`;
      if (this.uriCache.has(cacheKey)) return this.uriCache.get(cacheKey);
      const image = Zotero.Items.getByLibraryAndKeyAsync
        ? await Zotero.Items.getByLibraryAndKeyAsync(pdfItem.libraryID, key)
        : Zotero.Items.getByLibraryAndKey(pdfItem.libraryID, key);
      if (!image || image.deleted || !image.isEmbeddedImageAttachment?.()) {
        throw new Error('图片附件不存在或已删除');
      }
      const parent = !image.parentID ? null : (Zotero.Items.getAsync
        ? await Zotero.Items.getAsync(image.parentID)
        : Zotero.Items.get(image.parentID));
      const expectedTag = (scheme === 'zra-image' ? TAG_RICH : TAG_OWN) + pdfItem.key;
      const altTag = TAG_OWN + pdfItem.key;
      if (
        !parent || parent.deleted || !parent.isNote() ||
        (!parent.hasTag(expectedTag) && !parent.hasTag(altTag))
      ) {
        throw new Error('图片未归属当前 PDF 的资源笔记');
      }
      const file = await image.getFilePathAsync();
      if (!file || !(await image.fileExists())) throw new Error('图片本地文件缺失');
      const uri = await Zotero.File.generateDataURI(file, image.attachmentContentType);
      this.uriCache.set(cacheKey, uri);
      return uri;
    }

    getCommentText(reader, pdfItem, annotationKey, fallbackEl) {
      const mgr = reader?._internalReader?._annotationManager;
      const managed = mgr?._getAnnotationByID?.(annotationKey);
      if (managed && typeof managed.comment === 'string') return managed.comment;
      if (pdfItem) {
        const item = Zotero.Items.getByLibraryAndKey(pdfItem.libraryID, annotationKey);
        if (item && typeof item.annotationComment === 'string') return item.annotationComment;
      }
      return fallbackEl?.textContent || '';
    }

    async updateAnnotationComment(reader, pdfItem, annotationKey, mutator) {
      this.verifyAnnotation(pdfItem, annotationKey, true);
      const current = this.getCommentText(reader, pdfItem, annotationKey, null);
      const next = mutator(current);
      if (next === current) return next;
      const mgr = reader?._internalReader?._annotationManager;
      if (mgr?.updateAnnotations) {
        let updates = [{ id: annotationKey, comment: next }];
        const win = reader._iframeWindow;
        if (typeof Components !== 'undefined' && Components?.utils?.cloneInto && win) {
          try { updates = Components.utils.cloneInto(updates, win); } catch (_) {}
        }
        mgr.updateAnnotations(updates);
      } else {
        const item = Zotero.Items.getByLibraryAndKey(pdfItem.libraryID, annotationKey);
        item.annotationComment = next;
        await item.saveTx();
      }
      return next;
    }

    async pickImagePaths() {
      const Ci = Components.interfaces;
      const fp = Components.classes['@mozilla.org/filepicker;1'].createInstance(Ci.nsIFilePicker);
      const win = this.getWindow();
      if (!win) throw new Error('Zotero 主窗口不可用');
      try {
        fp.init(win.browsingContext, '选择批注图片（PNG / JPEG / GIF / WebP）', Ci.nsIFilePicker.modeOpenMultiple);
      } catch (_) {
        fp.init(win, '选择批注图片（PNG / JPEG / GIF / WebP）', Ci.nsIFilePicker.modeOpenMultiple);
      }
      fp.appendFilter('图片文件', '*.png;*.jpg;*.jpeg;*.gif;*.webp');
      const result = await new Promise(resolve => fp.open(resolve));
      if (result === Ci.nsIFilePicker.returnCancel) return [];
      const paths = [];
      const files = fp.files;
      if (files) {
        while (files.hasMoreElements()) {
          const f = files.getNext().QueryInterface(Ci.nsIFile);
          if (f?.path) paths.push(f.path);
        }
      } else if (fp.file?.path) {
        paths.push(fp.file.path);
      }
      return paths;
    }

    readClipboardImageBytes() {
      const Cc = Components.classes, Ci = Components.interfaces;
      const t = Cc['@mozilla.org/widget/transferable;1'].createInstance(Ci.nsITransferable);
      t.init(null);
      t.addDataFlavor('image/png');
      const cb = Cc['@mozilla.org/widget/clipboard;1'].getService(Ci.nsIClipboard);
      cb.getData(t, Ci.nsIClipboard.kGlobalClipboard);
      const out = {};
      try { t.getTransferData('image/png', out); } catch (_) {
        throw new Error('剪贴板没有图片。请先复制图片，或选择本地图片文件。');
      }
      if (!out.value) throw new Error('剪贴板没有图片。请先复制图片，或选择本地图片文件。');
      let stream;
      try {
        stream = out.value.QueryInterface(Ci.nsIInputStream);
      } catch (_) {
        const tools = Cc['@mozilla.org/image/tools;1'].getService(Ci.imgITools);
        stream = tools.encodeImage(out.value.QueryInterface(Ci.imgIContainer), 'image/png');
      }
      const input = Cc['@mozilla.org/binaryinputstream;1'].createInstance(Ci.nsIBinaryInputStream);
      input.setInputStream(stream);
      try {
        const size = input.available();
        if (size <= 0 || size > MAX_BYTES) throw new Error('剪贴板图片超过 20 MB 或为空');
        return new Uint8Array(input.readByteArray(size));
      } finally {
        input.close();
      }
    }

    async insertFromBytesList(reader, annotationKey, bytesList) {
      const pdfItem = this.getPdfItem(reader);
      if (!pdfItem) throw new Error('无法读取当前 PDF 附件');
      const keys = [];
      for (const bytes of bytesList) {
        keys.push(await this.importBytes(pdfItem, annotationKey, bytes));
      }
      if (!keys.length) return;
      await this.updateAnnotationComment(reader, pdfItem, annotationKey, text => appendImageTokens(text, keys));
      this.notify(reader, `已向批注评论插入 ${keys.length} 张图片`);
      const rState = this.readers.get(reader);
      if (rState) this.syncReader(rState);
    }

    async insertFromPaths(reader, annotationKey, paths) {
      if (!paths?.length) return;
      const list = [];
      for (const p of paths) {
        const stat = await IOUtils.stat(p);
        if (stat.size <= 0 || stat.size > MAX_BYTES) throw new Error('请选择小于 20 MB 的图片文件');
        list.push(await IOUtils.read(p));
      }
      await this.insertFromBytesList(reader, annotationKey, list);
    }

    async insertFromBlobs(reader, annotationKey, blobs) {
      if (!blobs?.length) return;
      const list = [];
      for (const blob of blobs) list.push(await this.blobToBytes(blob));
      await this.insertFromBytesList(reader, annotationKey, list);
    }

    handleError(reader, err) {
      Zotero.logError(err);
      this.notify(reader, '批注插图未完成：' + (err?.message || String(err)), true);
    }

    createHeaderButton(reader, doc, annotationKey) {
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'page-images-comment-btn';
      btn.dataset.pageImagesCommentBtn = annotationKey;
      btn.dataset.pageImagesOwned = 'true';
      btn.textContent = '插图';
      btn.title = '向该批注评论插入图片（也支持在评论框粘贴或拖入图片）';
      for (const evt of ['pointerdown', 'mousedown']) {
        btn.addEventListener(evt, e => e.stopPropagation());
      }
      btn.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        this.openMenu(reader, doc, btn, annotationKey);
      });
      this.nodes.add(btn);
      return btn;
    }

    onAnnotationHeader({ reader, doc, params, append }) {
      if (!this.active || reader?._type !== 'pdf') return;
      const ann = params?.annotation;
      if (!ann?.id || ann.readOnly || ann.type === 'ink' || !ASSET_KEY_RE.test(ann.id)) return;
      append(this.createHeaderButton(reader, doc, ann.id));
    }

    closeMenus(doc) {
      doc?.querySelectorAll?.('.page-images-comment-menu').forEach(el => el.remove());
    }

    openMenu(reader, doc, anchor, annotationKey) {
      const hadSame = anchor.dataset.menuOpen === 'true';
      this.closeMenus(doc);
      doc.querySelectorAll('.page-images-comment-btn[data-menu-open]').forEach(b => delete b.dataset.menuOpen);
      if (hadSame) return;
      anchor.dataset.menuOpen = 'true';
      const menu = doc.createElement('div');
      menu.className = 'page-images-comment-menu';
      menu.dataset.pageImagesOwned = 'true';
      for (const evt of ['pointerdown', 'mousedown']) {
        menu.addEventListener(evt, e => e.stopPropagation());
      }
      const makeItem = (label, handler) => {
        const b = doc.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.addEventListener('click', e => {
          e.preventDefault();
          e.stopPropagation();
          this.closeMenus(doc);
          delete anchor.dataset.menuOpen;
          Promise.resolve().then(handler).catch(err => this.handleError(reader, err));
        });
        return b;
      };
      menu.append(
        makeItem('粘贴图片', async () => {
          const bytes = this.readClipboardImageBytes();
          await this.insertFromBytesList(reader, annotationKey, [bytes]);
        }),
        makeItem('选择图片…', async () => {
          const paths = await this.pickImagePaths();
          await this.insertFromPaths(reader, annotationKey, paths);
        })
      );
      const rect = anchor.getBoundingClientRect();
      menu.style.top = `${Math.min(doc.defaultView.innerHeight - 90, rect.bottom + 4)}px`;
      menu.style.left = `${Math.max(8, Math.min(doc.defaultView.innerWidth - 140, rect.right - 120))}px`;
      doc.body.append(menu);
      this.nodes.add(menu);
    }

    extractClipboardImages(dt) {
      const out = [];
      if (dt?.items) {
        for (const item of dt.items) {
          if (item.kind === 'file') {
            const file = item.getAsFile?.();
            if (file && /^image\/(png|jpeg|gif|webp)$/i.test(file.type || '')) out.push(file);
          }
        }
      }
      if (!out.length && dt?.files) {
        for (const file of dt.files) {
          if (/^image\/(png|jpeg|gif|webp)$/i.test(file.type || '')) out.push(file);
        }
      }
      return out;
    }

    findEditablePreview(target) {
      const preview = target?.closest?.('.preview');
      if (!preview || preview.classList?.contains('read-only')) return null;
      const content = preview.querySelector?.('.comment .content[id]');
      if (!content || content.getAttribute('contenteditable') === 'false') return null;
      const key = content.getAttribute('id');
      return ASSET_KEY_RE.test(key || '') ? { preview, key } : null;
    }

    hookReader(reader) {
      const win = reader._iframeWindow;
      const doc = win?.document;
      if (!win || !doc?.head || !doc?.body) return null;
      const style = doc.createElement('style');
      style.dataset.pageImagesCommentStyle = 'true';
      style.dataset.pageImagesOwned = 'true';
      style.textContent = [
        '.page-images-comment-btn{border:1px solid #cbd5e1;border-radius:4px;background:transparent;color:inherit;font:11px/1.3 system-ui,sans-serif;padding:1px 6px;margin-right:4px;cursor:pointer;opacity:.85}',
        '.page-images-comment-btn:hover{opacity:1;border-color:#3b82f6}',
        '.page-images-comment-menu{position:fixed;z-index:100002;display:flex;flex-direction:column;gap:4px;min-width:120px;padding:6px;background:Canvas;color:CanvasText;border:1px solid #b9c6d4;border-radius:8px;box-shadow:0 8px 24px #0f172a2e}',
        '.page-images-comment-menu button{border:0;background:transparent;color:inherit;text-align:left;padding:6px 8px;border-radius:5px;font:12px/1.4 system-ui,sans-serif;cursor:pointer}',
        '.page-images-comment-menu button:hover{background:#2563eb1a}',
        '.page-images-comment-gallery{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 2px;padding:0}',
        '.annotation-popup .preview > .page-images-comment-gallery{padding:0 8px 6px;margin-top:4px}',
        '.page-images-comment-thumb{position:relative;display:inline-flex;align-items:center;justify-content:center;max-width:100%;min-width:64px;min-height:48px;border:1px solid #cbd5e1;border-radius:6px;overflow:hidden;background:#f8fafc;cursor:zoom-in}',
        '.page-images-comment-thumb img{display:block;max-width:100%;max-height:180px;width:auto;height:auto;object-fit:contain}',
        '.page-images-comment-thumb img[data-zpi-error="true"]{object-fit:contain;padding:4px;box-sizing:border-box}',
        '.page-images-comment-thumb-del{position:absolute;top:2px;right:2px;width:18px;height:18px;border:0;border-radius:50%;background:#0f172ab8;color:#fff;font:12px/18px sans-serif;padding:0;cursor:pointer;opacity:0;transition:opacity .12s}',
        '.page-images-comment-thumb:hover .page-images-comment-thumb-del{opacity:1}',
        '.page-images-comment-error{display:flex;align-items:center;justify-content:center;width:100%;height:100%;padding:4px;box-sizing:border-box;font:10px/1.25 system-ui,sans-serif;color:#b45309;text-align:center}',
        '.page-images-drop-target{outline:2px dashed #2563eb;outline-offset:2px;border-radius:6px}',
        '.page-images-comment-lightbox{position:fixed;inset:0;z-index:100003;background:#000b;display:flex;align-items:center;justify-content:center;padding:24px}',
        '.page-images-comment-lightbox-inner{position:relative;max-width:90vw;max-height:90vh;background:Canvas;color:CanvasText;border-radius:10px;padding:12px;box-shadow:0 16px 48px #0006}',
        '.page-images-comment-lightbox img{display:block;max-width:85vw;max-height:80vh;object-fit:contain}',
      ].join('');
      doc.head.append(style);
      this.nodes.add(style);

      const rState = { reader, win, doc, style, listeners: [], scheduled: false, observer: null };
      const listen = (target, type, fn, opts) => {
        target.addEventListener(type, fn, opts);
        rState.listeners.push(() => target.removeEventListener(type, fn, opts));
      };

      listen(win, 'paste', e => {
        const content = e.target?.closest?.('.comment .content[id]');
        if (!content || content.getAttribute('contenteditable') === 'false' || content.closest('.preview.read-only')) return;
        const key = content.getAttribute('id');
        if (!ASSET_KEY_RE.test(key || '')) return;
        const images = this.extractClipboardImages(e.clipboardData);
        if (!images.length) return;
        e.preventDefault();
        e.stopPropagation();
        this.insertFromBlobs(reader, key, images).catch(err => this.handleError(reader, err));
      }, true);

      listen(win, 'dragover', e => {
        const types = e.dataTransfer?.types;
        if (!types || !Array.from(types).includes('Files')) return;
        const found = this.findEditablePreview(e.target);
        if (!found) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
        found.preview.classList.add('page-images-drop-target');
      }, true);

      listen(win, 'dragleave', e => {
        const preview = e.target?.closest?.('.preview.page-images-drop-target');
        if (preview && !preview.contains(e.relatedTarget)) preview.classList.remove('page-images-drop-target');
      }, true);

      listen(win, 'drop', e => {
        doc.querySelectorAll('.page-images-drop-target').forEach(el => el.classList.remove('page-images-drop-target'));
        const found = this.findEditablePreview(e.target);
        if (!found) return;
        const images = this.extractClipboardImages(e.dataTransfer);
        if (!images.length) return;
        e.preventDefault();
        e.stopPropagation();
        this.insertFromBlobs(reader, found.key, images).catch(err => this.handleError(reader, err));
      }, true);

      listen(doc, 'pointerdown', e => {
        if (!e.target?.closest?.('.page-images-comment-menu, .page-images-comment-btn')) this.closeMenus(doc);
      }, true);

      listen(doc, 'keydown', e => {
        if (e.key === 'Escape') {
          this.closeMenus(doc);
          doc.querySelectorAll('.page-images-comment-lightbox').forEach(el => el.remove());
        }
      }, true);

      try {
        const MO = this.getWindow()?.MutationObserver || win.MutationObserver;
        if (typeof MO === 'function') {
          const obs = new MO(records => {
            const relevant = records.some(rec => {
              const el = rec.target?.nodeType === 1 ? rec.target : rec.target?.parentElement;
              return !el?.closest?.('[data-page-images-owned]');
            });
            if (relevant) this.scheduleSync(rState);
          });
          obs.observe(doc.body, { childList: true, subtree: true, characterData: true });
          rState.observer = obs;
        }
      } catch (err) {
        Zotero.logError(err);
      }

      this.readers.set(reader, rState);
      return rState;
    }

    scheduleSync(rState) {
      if (!this.active || rState.scheduled) return;
      rState.scheduled = true;
      const run = () => {
        rState.scheduled = false;
        if (this.active) this.syncReader(rState);
      };
      try {
        if (typeof rState.win?.requestAnimationFrame === 'function') {
          rState.win.requestAnimationFrame(run);
        } else {
          setTimeout(run, 0);
        }
      } catch (err) {
        rState.scheduled = false;
        Zotero.logError(err);
      }
    }

    syncReader(rState) {
      const { reader, doc } = rState;
      const pdfItem = this.getPdfItem(reader);
      if (!pdfItem) return;
      for (const popupPreview of doc.querySelectorAll('.annotation-popup .preview:not(.read-only)')) {
        if (popupPreview.querySelector('.page-images-comment-btn')) continue;
        const content = popupPreview.querySelector('.comment .content[id]');
        const key = content?.getAttribute('id');
        const end = popupPreview.querySelector('header .end');
        if (end && ASSET_KEY_RE.test(key || '')) {
          const btn = this.createHeaderButton(reader, doc, key);
          const more = end.querySelector('.more');
          if (more) end.insertBefore(btn, more);
          else end.append(btn);
        }
      }
      for (const preview of doc.querySelectorAll('.preview')) {
        const commentBox = preview.querySelector('.comment');
        const content = commentBox?.querySelector('.content[id]');
        const annotationKey = content?.getAttribute('id');
        if (!commentBox || !ASSET_KEY_RE.test(annotationKey || '')) continue;
        const text = this.getCommentText(reader, pdfItem, annotationKey, content);
        const refs = parseCommentImageRefs(text);
        const existing = preview.querySelector(':scope > .page-images-comment-gallery');
        if (!refs.length) {
          existing?.remove();
          continue;
        }
        const readOnly = preview.classList.contains('read-only');
        const sig = `${annotationKey}|${readOnly ? 'ro' : 'rw'}|${refs.map(r => `${r.scheme}:${r.key}:${r.alt}`).join(',')}`;
        if (existing?.dataset.pageImagesSig === sig) continue;
        const gallery = existing || doc.createElement('div');
        if (!existing) {
          for (const evt of ['pointerdown', 'mousedown']) {
            gallery.addEventListener(evt, e => e.stopPropagation());
          }
        }
        gallery.className = 'page-images-comment-gallery';
        gallery.dataset.pageImagesOwned = 'true';
        gallery.dataset.pageImagesGallery = annotationKey;
        gallery.dataset.pageImagesSig = sig;
        while (gallery.firstChild) gallery.firstChild.remove();
        for (const ref of refs) {
          const thumb = doc.createElement('div');
          thumb.className = 'page-images-comment-thumb';
          thumb.dataset.pageImagesOwned = 'true';
          const img = doc.createElement('img');
          img.alt = ref.alt || '批注图片';
          img.title = '点击放大查看';
          img.dataset.assetKey = ref.key;
          thumb.append(img);
          thumb.addEventListener('click', e => {
            if (e.target?.closest?.('.page-images-comment-thumb-del')) return;
            e.stopPropagation();
            if (img.src) this.openLightbox(doc, img.src, img.alt);
          });
          if (!readOnly) {
            const del = doc.createElement('button');
            del.type = 'button';
            del.className = 'page-images-comment-thumb-del';
            del.title = '从评论中移除此图片';
            del.textContent = '×';
            del.addEventListener('click', e => {
              e.preventDefault();
              e.stopPropagation();
              this.removeCommentImage(reader, pdfItem, annotationKey, ref).catch(err => this.handleError(reader, err));
            });
            thumb.append(del);
          }
          gallery.append(thumb);
          this.resolveImage(pdfItem, ref.key, ref.scheme).then(uri => {
            if (!img.isConnected || img.dataset.assetKey !== ref.key) return;
            img.src = uri;
          }).catch(err => {
            if (!thumb.isConnected || img.dataset.assetKey !== ref.key) return;
            img.remove();
            const msg = doc.createElement('div');
            msg.className = 'page-images-comment-error';
            msg.textContent = `图片不可用`;
            msg.title = err?.message || '图片不可用';
            thumb.append(msg);
          });
        }
        if (!existing) {
          commentBox.after(gallery);
          this.nodes.add(gallery);
        }
      }
    }

    async removeCommentImage(reader, pdfItem, annotationKey, ref) {
      const win = this.getWindow();
      if (typeof Services !== 'undefined' && Services?.prompt?.confirm && win) {
        if (!Services.prompt.confirm(win, '移除批注图片', '从这条批注评论中移除该图片引用？')) return;
      }
      await this.updateAnnotationComment(reader, pdfItem, annotationKey, text => removeImageToken(text, ref.key, ref.scheme));
      this.notify(reader, '已从批注评论移除图片');
      const rState = this.readers.get(reader);
      if (rState) this.syncReader(rState);
    }

    openLightbox(doc, src, alt) {
      doc.querySelectorAll('.page-images-comment-lightbox').forEach(el => el.remove());
      const modal = doc.createElement('div');
      modal.className = 'page-images-comment-lightbox';
      modal.dataset.pageImagesOwned = 'true';
      modal.tabIndex = -1;
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-label', '查看批注图片');
      const inner = doc.createElement('div');
      inner.className = 'page-images-comment-lightbox-inner';
      const img = doc.createElement('img');
      img.src = src;
      img.alt = alt || '批注图片';
      inner.append(img);
      modal.append(inner);
      const close = () => modal.remove();
      modal.addEventListener('click', e => { if (e.target === modal) close(); });
      modal.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
      doc.body.append(modal);
      modal.focus?.();
      this.nodes.add(modal);
    }

    detachReader(rState) {
      try { rState.observer?.disconnect(); } catch (_) {}
      for (const unlisten of rState.listeners) {
        try { unlisten(); } catch (_) {}
      }
      try {
        rState.style?.remove();
        rState.doc?.querySelectorAll?.('[data-page-images-owned], .page-images-comment-gallery, .page-images-comment-menu, .page-images-comment-lightbox, .page-images-comment-btn')
          .forEach(el => el.remove());
        rState.doc?.querySelectorAll?.('.page-images-drop-target').forEach(el => el.classList.remove('page-images-drop-target'));
      } catch (_) {}
    }
  }

  PageImagesComments.helpers = helpers;
  return PageImagesComments;
})();
if (typeof module !== 'undefined') module.exports = PageImagesComments;
