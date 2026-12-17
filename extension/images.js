const DEFAULT_THEME_ID = 'cobalt';
const CARD_THEMES = [
  { id: 'cobalt', group: 'academic', label: '深海钴蓝', border: '#2563eb', outline: '#1d4ed8', header: '#eff6ff', divider: '#bfdbfe', text: '#0f172a', btnHover: '#dbeafe', shadow: '0 2px 8px rgba(37,99,235,.16)', resize: '#2563eb', dot: '#2563eb', dotRing: '#ffffff' },
  { id: 'teal', group: 'academic', label: '墨青黛绿', border: '#0f766e', outline: '#115e59', header: '#f0fdfa', divider: '#99f6e4', text: '#134e4a', btnHover: '#ccfbf1', shadow: '0 2px 8px rgba(15,118,110,.16)', resize: '#0f766e', dot: '#0f766e', dotRing: '#ffffff' },
  { id: 'ink', group: 'academic', label: '极简墨黑', border: '#1e293b', outline: '#0f172a', header: '#f1f5f9', divider: '#cbd5e1', text: '#09090b', btnHover: '#e2e8f0', shadow: '0 2px 8px rgba(15,23,42,.18)', resize: '#1e293b', dot: '#1e293b', dotRing: '#ffffff' },
  { id: 'navy', group: 'academic', label: '藏青深顶栏', border: '#1e3a5f', outline: '#172554', header: '#1e3a5f', divider: '#1e3a5f', text: '#ffffff', btnHover: 'rgba(255,255,255,.18)', shadow: '0 3px 10px rgba(30,58,95,.24)', resize: '#1e3a5f', dot: '#60a5fa', dotRing: '#ffffff' },
  { id: 'indigo', group: 'academic', label: '学院靛紫', border: '#4f46e5', outline: '#4338ca', header: '#eef2ff', divider: '#c7d2fe', text: '#1e1b4b', btnHover: '#e0e7ff', shadow: '0 2px 8px rgba(79,70,229,.16)', resize: '#4f46e5', dot: '#4f46e5', dotRing: '#ffffff' },
  { id: 'wine', group: 'academic', label: '胭脂酒红', border: '#9f1239', outline: '#881337', header: '#fff1f2', divider: '#fecdd3', text: '#4c0519', btnHover: '#ffe4e6', shadow: '0 2px 8px rgba(159,18,57,.16)', resize: '#9f1239', dot: '#9f1239', dotRing: '#ffffff' },
  { id: 'z-yellow', group: 'zotero', label: '黄色', border: '#e5b800', outline: '#ca8a04', header: '#fffbeb', divider: '#fde047', text: '#1f2937', btnHover: '#fef08a', shadow: '0 2px 8px rgba(234,179,8,.20)', resize: '#e5b800', dot: '#ffd400', dotRing: '#ffffff' },
  { id: 'z-red', group: 'zotero', label: '红色', border: '#ff6666', outline: '#ef4444', header: '#fff1f2', divider: '#fecaca', text: '#450a0a', btnHover: '#ffe4e6', shadow: '0 2px 8px rgba(255,102,102,.20)', resize: '#ff6666', dot: '#ff6666', dotRing: '#ffffff' },
  { id: 'z-green', group: 'zotero', label: '绿色', border: '#5fb236', outline: '#4d9a28', header: '#f2faee', divider: '#c5e8b4', text: '#143308', btnHover: '#e1f4d8', shadow: '0 2px 8px rgba(95,178,54,.20)', resize: '#5fb236', dot: '#5fb236', dotRing: '#ffffff' },
  { id: 'z-blue', group: 'zotero', label: '蓝色', border: '#2ea8e5', outline: '#0284c7', header: '#eff9fe', divider: '#bae6fd', text: '#0c2d48', btnHover: '#e0f2fe', shadow: '0 2px 8px rgba(46,168,229,.20)', resize: '#2ea8e5', dot: '#2ea8e5', dotRing: '#ffffff' },
  { id: 'z-purple', group: 'zotero', label: '紫色', border: '#a28ae5', outline: '#7c5cd6', header: '#f5f2fd', divider: '#ddd3fa', text: '#2e1a66', btnHover: '#ebe4fc', shadow: '0 2px 8px rgba(162,138,229,.22)', resize: '#a28ae5', dot: '#a28ae5', dotRing: '#ffffff' },
  { id: 'z-magenta', group: 'zotero', label: '洋红色', border: '#e56eee', outline: '#c026d3', header: '#fdf2fe', divider: '#f5c6fa', text: '#4a044e', btnHover: '#fae2fd', shadow: '0 2px 8px rgba(229,110,238,.20)', resize: '#e56eee', dot: '#e56eee', dotRing: '#ffffff' },
  { id: 'z-orange', group: 'zotero', label: '橙色', border: '#f19837', outline: '#d97706', header: '#fff7ed', divider: '#fed7aa', text: '#431407', btnHover: '#ffedd5', shadow: '0 2px 8px rgba(241,152,55,.20)', resize: '#f19837', dot: '#f19837', dotRing: '#ffffff' },
  { id: 'z-gray', group: 'zotero', label: '灰色', border: '#9ca3af', outline: '#6b7280', header: '#f5f5f5', divider: '#d4d4d4', text: '#1f2937', btnHover: '#e5e5e5', shadow: '0 2px 8px rgba(156,163,175,.22)', resize: '#9ca3af', dot: '#aaaaaa', dotRing: '#ffffff' },
];
const CARD_THEME_GROUPS = [
  { key: 'zotero', title: 'Zotero 标注同色' },
  { key: 'academic', title: '精选学术配色' },
];
const CARD_THEME_MAP = Object.fromEntries(CARD_THEMES.map(t => [t.id, t]));

var PageImages = class {
  constructor(config) {
    Object.assign(this,config);
    this.sessions = new Map(); this.stores = new Map(); this.nodes = new Set(); this.pendingWrites = new Set();
    this.onToolbar = this.onToolbar.bind(this);
  }
  resolveTheme(themeId) {
    return CARD_THEME_MAP[themeId] || CARD_THEME_MAP[DEFAULT_THEME_ID];
  }
  buildThemeSwatch(d, t, compact = false) {
    const sw = d.createElement('span');
    const w = compact ? 14 : 16, h = compact ? 12 : 14;
    if (t.group === 'zotero') {
      sw.style.cssText = `display:inline-block;width:${w}px;height:${h}px;border-radius:3px;flex-shrink:0;background:${t.dot};border:1px solid rgba(15,23,42,.18);box-sizing:border-box;`;
      return sw;
    }
    sw.style.cssText = `display:inline-flex;align-items:center;justify-content:center;width:${w}px;height:${h}px;border-radius:3px;flex-shrink:0;border:2px solid ${t.border};background:${t.header};box-sizing:border-box;`;
    const bar = d.createElement('span');
    bar.style.cssText = `display:block;width:${compact ? 6 : 8}px;height:2px;border-radius:1px;background:${t.text};`;
    sw.append(bar);
    return sw;
  }
  buildCardCSS() {
    const def = this.resolveTheme(DEFAULT_THEME_ID);
    const themeVars = t => `--zpi-border:${t.border};--zpi-outline:${t.outline};--zpi-header:${t.header};--zpi-divider:${t.divider};--zpi-text:${t.text};--zpi-btn-hover:${t.btnHover};--zpi-shadow:${t.shadow};--zpi-resize:${t.resize};--zpi-dot:${t.dot};--zpi-dot-ring:${t.dotRing}`;
    const overrides = CARD_THEMES.map(t => `.page-image-card[data-theme="${t.id}"]{${themeVars(t)}}`).join('');
    return `.page-images-placing .page{cursor:crosshair!important}.page-images-dragging,.page-images-dragging *{user-select:none!important}.page-image-card{${themeVars(def)};box-sizing:border-box;position:absolute;z-index:25;pointer-events:auto;border:2px solid var(--zpi-border);border-radius:6px;background:white;box-shadow:var(--zpi-shadow);overflow:hidden;min-width:30px;min-height:24px;user-select:none}${overrides}.page-image-card:focus-within,.page-image-card:hover{outline:2px solid var(--zpi-outline);outline-offset:1px}.page-image-head{height:24px;display:flex;align-items:center;gap:2px;background:var(--zpi-header);border-bottom:1px solid var(--zpi-divider);color:var(--zpi-text);font:700 12px/1.2 "SimHei","Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif;cursor:move;overflow:hidden}.page-image-title{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-left:7px;font-weight:700;color:var(--zpi-text)}.page-image-head button{border:0;background:transparent;color:var(--zpi-text);cursor:pointer;min-width:22px;height:24px;padding:0;font:700 14px sans-serif;border-radius:4px}.page-image-head button:hover{background:var(--zpi-btn-hover)}.page-image-theme-btn{display:inline-flex;align-items:center;justify-content:center;min-width:22px}.page-image-theme-dot{width:11px;height:11px;border-radius:50%;background:var(--zpi-dot);border:1.5px solid var(--zpi-dot-ring);box-shadow:0 0 0 1px rgba(15,23,42,.22);box-sizing:border-box;pointer-events:none}.page-image-content{width:100%;height:calc(100% - 24px);object-fit:contain;display:block;cursor:zoom-in}.page-image-resize{position:absolute;right:0;bottom:0;width:18px;height:18px;cursor:nwse-resize;background:linear-gradient(135deg,transparent 55%,var(--zpi-resize) 56%,var(--zpi-resize) 62%,transparent 63%,transparent 73%,var(--zpi-resize) 74%,var(--zpi-resize) 80%,transparent 81%);border:0;touch-action:none}.page-image-card[data-collapsed=true] .page-image-head{height:100%;border-bottom:0}.page-image-card[data-collapsed=true] .page-image-head button{height:20px}.page-image-card[data-collapsed=true] .page-image-content,.page-image-card[data-collapsed=true] .page-image-resize{display:none}.page-image-theme-menu{position:fixed;z-index:100002;background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:8px;padding:7px;box-shadow:0 10px 28px rgba(15,23,42,.22);display:flex;flex-direction:column;gap:6px;width:232px;max-height:calc(100vh - 16px);overflow-y:auto;box-sizing:border-box}.page-image-theme-group-title{font:600 11px/1.2 system-ui,sans-serif;color:#64748b;padding:2px 2px 0}.page-image-theme-divider{border-top:1px solid #e2e8f0;padding-top:6px}.page-image-theme-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.page-image-theme-option{display:flex;align-items:center;gap:6px;padding:5px 7px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;cursor:pointer;font:500 12px/1.25 system-ui,sans-serif;text-align:left}.page-image-theme-option:hover{background:#f8fafc}.page-image-theme-option[aria-pressed=true]{border:2px solid #0f172a;font-weight:700;background:#f8fafc}`;
  }
  closeThemeMenu(v) {
    if (!v?.themeMenu) return;
    try { v.themeMenu.remove(); } catch (_) {}
    v.themeMenu = null;
    v.themeMenuFor = null;
  }
  openThemeMenu(s, v, id, anchorBtn) {
    if (v.themeMenu && v.themeMenuFor === id) {
      this.closeThemeMenu(v);
      return;
    }
    this.closeThemeMenu(v);
    const record = s.store?.data?.images?.find(i => i.id === id);
    if (!record) return;
    const current = this.resolveTheme(record.theme);
    const d = v.doc, menu = d.createElement('div');
    menu.className = 'page-image-theme-menu';
    menu.dataset.pageImagesThemeMenu = 'true';
    menu.dataset.imageId = id;
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', '选择图片配色');
    CARD_THEME_GROUPS.forEach((grp, gIdx) => {
      const groupTitle = d.createElement('div');
      groupTitle.className = gIdx > 0 ? 'page-image-theme-group-title page-image-theme-divider' : 'page-image-theme-group-title';
      groupTitle.textContent = grp.title;
      menu.append(groupTitle);
      const grid = d.createElement('div');
      grid.className = 'page-image-theme-grid';
      for (const t of CARD_THEMES.filter(item => item.group === grp.key)) {
        const opt = this.button(d, '', this.safe(async () => {
          this.closeThemeMenu(v);
          await this.edit(s, id, i => { i.theme = t.id; });
        }, s), '切换为「' + t.label + '」');
        opt.removeAttribute('style');
        opt.className = 'page-image-theme-option';
        opt.dataset.pageImagesThemeOption = t.id;
        opt.setAttribute('role', 'menuitemradio');
        opt.setAttribute('aria-pressed', t.id === current.id ? 'true' : 'false');
        const sw = this.buildThemeSwatch(d, t, false);
        const label = d.createElement('span');
        label.textContent = t.label;
        label.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
        opt.append(sw, label);
        grid.append(opt);
      }
      menu.append(grid);
    });
    menu.addEventListener('pointerdown', e => { this.suppressNativePointer(v, e); e.stopPropagation(); });
    menu.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); this.clearNativePointer(v); });
    menu.addEventListener('click', e => e.stopPropagation());
    d.body.append(menu);
    const r = anchorBtn?.getBoundingClientRect?.() || { left: 100, right: 122, top: 100, bottom: 124 };
    const vw = v.win?.innerWidth || 800, vh = v.win?.innerHeight || 600;
    const menuW = 232, menuH = Math.min(menu.offsetHeight || 290, vh - 16);
    const left = Math.max(8, Math.min((r.right ?? (r.left + 22)) - menuW, vw - menuW - 8));
    const top = r.bottom + 4 + menuH <= vh ? r.bottom + 4 : Math.max(8, Math.min(r.top - menuH - 4, vh - menuH - 8));
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    v.themeMenu = menu;
    v.themeMenuFor = id;
  }
  getWindow() {
    return this.win && !this.win.closed ? this.win : (this.win = Zotero.getMainWindow());
  }
  setWindow(win) {
    this.win = win;
    if (this.active) this.scan();
  }
  async start() {
    this.active = true;
    this.win = Zotero.getMainWindow();
    this.io = IOUtils; this.paths = PathUtils;
    if (!this.io || !this.paths) throw new Error('Zotero 文件接口不可用');
    this.directory = this.paths.join(Zotero.DataDirectory.dir,'page-image-notes');
    await this.io.makeDirectory(this.directory,{ignoreExisting:true});
    Zotero.Reader.registerEventListener('renderToolbar',this.onToolbar,this.id);
    if (this.commentImagesClass) {
      this.comments = new this.commentImagesClass({
        id: this.id,
        getWindow: () => this.getWindow(),
        notify: (reader, msg, isErr) => { const s = this.sessions.get(reader); if (s) this.notice(s, msg, isErr); },
      });
      this.comments.start();
    }
    this.scan();
    const setInt = this.win?.setInterval ? this.win.setInterval.bind(this.win) : (typeof setInterval === 'function' ? setInterval : globalThis.setInterval);
    this.timerHost = this.win?.setInterval ? this.win : (typeof clearInterval === 'function' ? { clearInterval } : globalThis);
    if (setInt) this.timer = setInt(()=>this.scan(),1000);
  }
  async md5File(pdfPath) {
    const internal=Zotero.Utilities?.Internal;
    if(typeof internal?.md5Async==='function')return internal.md5Async(pdfPath);
    if(typeof internal?.md5==='function')return internal.md5(Zotero.File.pathToFile(pdfPath),true);
    throw new Error('Zotero MD5 接口不可用');
  }
  safe(callback,session) {
    // Event cancellation must happen before the native reader sees the event.
    return (...args)=>{try{return Promise.resolve(callback(...args)).catch(e=>this.error(e,session));}catch(e){this.error(e,session);}};
  }
  error(error,session) {
    Zotero.logError(error); this.lastError = String(error);this.lastStack=error.stack;
    this.notice(session,'未完成：'+(error.message||String(error)),true);
  }
  notice(s,text,isError=false) {
    if (s?.status) {s.status.textContent=text;s.status.style.color=isError?'#ae2626':'#315d68';}
    if (s?.toast) {s.toast.textContent=text;s.toast.style.display='block';}
    if (s) {
      s.reader._iframeWindow.clearTimeout(s.toastTimer);
      if (!s.pending) s.toastTimer=s.reader._iframeWindow.setTimeout(()=>{if(s.toast)s.toast.style.display='none';},6500);
    }
  }
  button(doc,text,fn,title=text) {
    const b=doc.createElement('button');b.type='button';b.textContent=text;b.title=title;
    b.style.cssText='font:12px/1.4 system-ui,sans-serif;padding:7px 11px;border:1px solid #b9c6d4;border-radius:6px;background:Canvas;color:CanvasText;cursor:pointer;';
    // Explicit event property also works for buttons appended by Reader hooks.
    b.onclick=fn;return b;
  }
  onToolbar({reader,doc,append}) {
    if(reader._type!=='pdf'||doc.querySelector('[data-page-images-toolbar]'))return;
    const b=this.button(doc,'图片',this.safe(async()=>{
      const s=await this.attach(reader);this.togglePanel(s);
    }),'在 PDF 页面放置图片');
    b.dataset.pageImagesToolbar='true';append(b);this.nodes.add(b);
  }
  scan() {
    if(!this.active)return;
    for(const reader of Zotero.Reader._readers) {
      try {
        if(reader._type!=='pdf')continue;
        const doc=reader._iframeWindow?.document;
        const bar=doc?.querySelector('.toolbar .end, .toolbar .right');
        if(bar)this.onToolbar({reader,doc,append:b=>bar.append(b)});
        if(reader._internalReader?._primaryView?._iframeWindow&&!this.sessions.has(reader))this.attach(reader).catch(e=>this.error(e));
      } catch(e) { /* Unloaded background reader; retry after it is restored. */ }
    }
    for(const [r,s] of this.sessions) {
      if(!Zotero.Reader._readers.includes(r)) {this.detach(s);this.sessions.delete(r);continue;}
      try {this.hookViews(s);}catch(e) {/* A closing reader is cleaned on the next scan. */}
    }
    try {this.comments?.scan();}catch(e) {Zotero.logError(e);}
  }
  async attach(reader) {
    if(this.sessions.has(reader))return this.sessions.get(reader);
    const s={reader,views:new Map(),hidden:false,pending:null,ready:false};this.sessions.set(reader,s);
    try {
      await reader._initPromise;
      const doc=reader._iframeWindow.document;
      s.toast=doc.createElement('div');s.toast.dataset.pageImagesToast='true';
      s.toast.style.cssText='display:none;position:fixed;left:50%;top:48px;transform:translateX(-50%);max-width:70%;padding:9px 15px;border:1px solid #6ba3b2;background:#f1fbff;color:#123e4b;border-radius:7px;z-index:100000;font:13px/1.5 sans-serif;pointer-events:none;';
      doc.body.append(s.toast);
      s.onEscape=e=>{if(e.key==='Escape'&&s.pending)this.cancel(s);};
      s.onPaste=e=>this.handlePaste(s,e);
      doc.addEventListener('keydown',s.onEscape,true);
      doc.addEventListener('paste',s.onPaste,true);
      s.store=await this.storeFor(reader._item||Zotero.Items.get(reader.itemID));
      if(!this.active){this.detach(s);return s;}
      s.ready=true;this.hookViews(s);return s;
    }catch(e){this.sessions.delete(reader);this.detach(s);throw e;}
  }
  async storeFor(item) {
    const token=item.libraryID+'-'+item.key;
    if(this.stores.has(token))return this.stores.get(token);
    const promise=(async()=>{
      if(!/^[A-Z0-9]{8}$/.test(item.key))throw new Error('PDF 附件标识无效');
      const path=this.paths.join(this.directory,token+'.json');
      const identity={libraryID:item.libraryID,key:item.key};
      const pdfPath=await item.getFilePathAsync();if(!pdfPath)throw new Error('PDF 文件不可读');
      const pdfMD5=await this.md5File(pdfPath);
      let data={schema:1,...identity,pdfMD5,images:[]};
      if(await this.io.exists(path)) {
        const stat=await this.io.stat(path);if(stat.size>this.core.MAX_FILE)throw new Error('图片文件超过 80 MB，请先备份并检查');
        data=this.core.validate(JSON.parse(await this.io.readUTF8(path)),identity);
      }
      return {path,identity,data,blocked:data.pdfMD5!==pdfMD5,queue:Promise.resolve(),pdfPath};
    })();
    this.stores.set(token,promise);
    try {const store=await promise;this.stores.set(token,store);return store;}
    catch(e){this.stores.delete(token);throw e;}
  }
  async commit(store,mutator) {
    if(store.blocked)throw new Error('PDF 文件已变化，已暂停图片定位；原图片数据仍保留。');
    const operation=store.queue.catch(()=>{}).then(async()=>{
      if(await this.md5File(store.pdfPath)!==store.data.pdfMD5){store.blocked=true;throw new Error('PDF 文件已变化，已暂停图片定位；原图片数据仍保留。');}
      const next=this.core.copy(store.data);await mutator(next);
      this.core.validate(next,store.identity);next.updated=new Date().toISOString();
      const text=JSON.stringify(next);
      if(text.length>this.core.MAX_FILE)throw new Error('本附件图片超过 80 MB，无法继续保存');
      await this.io.writeUTF8(store.path,text,{tmpPath:store.path+'.tmp',backupFile:store.path+'.bak'});
      store.data=next;this.refreshStore(store);return next;
    });
    store.queue=operation;this.pendingWrites.add(operation);
    try{return await operation;}catch(e){this.refreshStore(store);throw e;}finally{this.pendingWrites.delete(operation);}
  }
  refreshStore(store) {
    store.renderError=null;
    for(const s of this.sessions.values())if(s.store===store){
      for(const v of s.views.values())try{this.render(s,v);}catch(e){store.renderError=String(e);this.error(e,s);}
      this.updateCount(s);
    }
  }
  updateCount(s) {if(s.count)s.count.textContent=`本 PDF：${s.store.data.images.filter(i=>!i.deleted).length} 张图片 · 仅在本机保存`;}
  togglePanel(s) {
    if(s.panel){s.panel.remove();s.panel=null;return;}
    if(!s.ready){this.notice(s,'正在读取图片，请稍后再点一次');return;}
    const doc=s.reader._iframeWindow.document,p=doc.createElement('section');s.panel=p;
    p.dataset.pageImagesPanel='true';p.setAttribute('aria-label','页内图片');
    p.style.cssText='position:fixed;right:14px;top:46px;width:350px;max-width:calc(100vw - 56px);max-height:80vh;overflow:auto;z-index:99999;background:Canvas;color:CanvasText;box-shadow:0 12px 40px #132b4626;border:1px solid #b9c6d4;border-radius:12px;padding:18px;font:13px/1.65 system-ui,sans-serif;';
    const heading=doc.createElement('strong');heading.textContent='页内图片';heading.style.cssText='font-size:17px;font-weight:650;';p.append(heading);
    const close=this.button(doc,'关闭',()=>this.togglePanel(s));close.style.float='right';p.append(close);
    const intro=doc.createElement('p');intro.textContent='先粘贴或选择图片，再点击 PDF 页面确定位置。拖动图片顶栏移动，拖动右下角缩放。';p.append(intro);
    const row=doc.createElement('div');row.style.cssText='display:flex;gap:8px;margin:10px 0;';
    const paste=this.button(doc,'粘贴图片',this.safe(()=>this.pasteClipboard(s),s));paste.style.cssText+='background:#2864c5;color:white;border-color:#2864c5;flex:1;';
    const choose=this.button(doc,'选择图片…',this.safe(()=>this.chooseImage(s),s));choose.style.flex='1';row.append(paste,choose);p.append(row);
    const exportPDF=this.button(doc,'导出 PDF（含图片）…',this.safe(()=>this.exportPDF(s),s));exportPDF.dataset.pageImagesExport='true';exportPDF.style.cssText+='width:100%;margin:2px 0 7px;font-weight:600;';p.append(exportPDF);
    const row2=doc.createElement('div');row2.style.cssText=row.style.cssText;
    const hidden=this.button(doc,s.hidden?'显示图片':'隐藏图片',()=>{s.hidden=!s.hidden;hidden.textContent=s.hidden?'显示图片':'隐藏图片';for(const v of s.views.values())this.render(s,v);});
    row2.append(hidden,this.button(doc,'恢复上一张',this.safe(()=>this.restore(s),s)));p.append(row2);
    const row3=doc.createElement('div');row3.style.cssText=row.style.cssText;
    row3.append(this.button(doc,'导出图片备份',this.safe(()=>this.exportData(s),s)),this.button(doc,'导入备份',this.safe(()=>this.importData(s),s)));p.append(row3);
    s.count=doc.createElement('p');s.count.style.cssText='font-size:12px;margin:12px 0 8px;padding-top:12px;border-top:1px solid #b9c6d466;';p.append(s.count);this.updateCount(s);
    s.status=doc.createElement('div');s.status.setAttribute('role','status');p.append(s.status);
    const hint=doc.createElement('small');hint.style.cssText='display:block;opacity:.8;margin-top:8px;line-height:1.65;';hint.textContent='双击图片可放大、填写说明；点击图片顶栏色点可为每张图片独立切换配色。上方导出按钮会将所有未移除图片（含折叠、隐藏图片）写入新 PDF，并保留原生批注。图片数据仅存本机；迁移请导出备份。批注评论也支持插图：点击批注右上角“插图”，或在评论框内直接粘贴/拖入图片。';p.append(hint);
    doc.body.append(p);
    if(s.store.blocked)this.notice(s,'PDF 文件已变化，图片定位已暂停。原图片数据已保留。',true);
  }
  async picker(title,save,pattern,defaultName='page-images-backup.json') {
    const Ci=Components.interfaces;
    const fp=Components.classes['@mozilla.org/filepicker;1'].createInstance(Ci.nsIFilePicker);
    const win=this.getWindow();if(!win)throw new Error('Zotero 主窗口不可用');
    const mode=save?Ci.nsIFilePicker.modeSave:Ci.nsIFilePicker.modeOpen;
    try{fp.init(win.browsingContext,title,mode);}catch(_){fp.init(win,title,mode);}
    fp.appendFilter(pattern==='*.pdf'?'PDF 文档':'支持的文件',pattern);
    if(save){fp.defaultString=defaultName;fp.defaultExtension=defaultName.split('.').pop();}
    const result=await new Promise(resolve=>fp.open(resolve));
    return result===Ci.nsIFilePicker.returnCancel?null:fp.file.path;
  }
  async chooseImage(s) {
    const path=await this.picker('选择图片（PNG / JPEG / WebP）',false,'*.png;*.jpg;*.jpeg;*.webp');if(!path)return;
    await this.armFile(s,path);
  }
  async armFile(s,path) {
    const stat=await this.io.stat(path);if(stat.size>20*1024*1024)throw new Error('请选择小于 20 MB 的图片');
    const ext=path.split('.').pop().toLowerCase();const mime={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'}[ext];
    if(!mime)throw new Error('请选择 PNG、JPEG 或 WebP 图片');
    const bytes=await this.io.read(path);
    const data=await this.decode(s,bytes,mime);this.arm(s,data,this.paths.filename(path));
  }
  async decode(s,bytes,mime) {
    const w=s.reader._iframeWindow;
    const url=w.URL.createObjectURL(new w.Blob([bytes],{type:mime}));
    try {
      const img=new w.Image();img.src=url;await img.decode();
      if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>100000000)throw new Error('图片尺寸无效或过大');
      const scale=Math.min(1,4096/Math.max(img.naturalWidth,img.naturalHeight));
      const c=w.document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      const data=c.toDataURL('image/png');this.core.imageURL(data);
      return {data,width:c.width,height:c.height};
    } finally {w.URL.revokeObjectURL(url);}
  }
  async pasteClipboard(s) {
    const Cc=Components.classes,Ci=Components.interfaces;
    const t=Cc['@mozilla.org/widget/transferable;1'].createInstance(Ci.nsITransferable);t.init(null);
    t.addDataFlavor('image/png');
    const cb=Cc['@mozilla.org/widget/clipboard;1'].getService(Ci.nsIClipboard);
    cb.getData(t,Ci.nsIClipboard.kGlobalClipboard);
    const out={};
    try{t.getTransferData('image/png',out);}catch(e){throw new Error('剪贴板没有图片。请先复制图片，或使用“选择图片”。');}
    if(!out.value)throw new Error('剪贴板没有图片。请先复制图片，或使用“选择图片”。');
    let stream;
    try{stream=out.value.QueryInterface(Ci.nsIInputStream);}catch(e){
      const tools=Cc['@mozilla.org/image/tools;1'].getService(Ci.imgITools);
      stream=tools.encodeImage(out.value.QueryInterface(Ci.imgIContainer),'image/png');
    }
    const input=Cc['@mozilla.org/binaryinputstream;1'].createInstance(Ci.nsIBinaryInputStream);input.setInputStream(stream);
    let bytes;try{const size=input.available();if(size>20*1024*1024)throw new Error('图片超过 20 MB');bytes=new Uint8Array(input.readByteArray(size));}finally{input.close();}
    this.arm(s,await this.decode(s,bytes,'image/png'),'剪贴板图片');
  }
  arm(s,image,caption) {
    if(s.store.blocked)throw new Error('PDF 文件已变化，无法定位图片');
    s.pending={...image,caption};s.hidden=false;
    if(s.panel){s.panel.remove();s.panel=null;}
    for(const v of s.views.values())v.doc.documentElement.classList.add('page-images-placing');
    this.notice(s,'图片已就绪：点击 PDF 页面放置；按 Esc 取消。');
  }
  cancel(s) {
    s.pending=null;
    for(const v of s.views.values())v.doc.documentElement.classList.remove('page-images-placing');
    if(s.toast)s.toast.style.display='none';
  }
  handlePaste(s,e) {
    if(e.target.closest?.('input,textarea,[contenteditable=true]'))return;
    const files=e.clipboardData?.files;
    if(files?.length&&/^image\/(png|jpeg|webp)$/.test(files[0].type)) {
      e.preventDefault();e.stopPropagation();const f=files[0];
      this.safe(async()=>{if(f.size>20*1024*1024)throw new Error('图片超过 20 MB');this.arm(s,await this.decode(s,await f.arrayBuffer(),f.type),'剪贴板图片');},s)();
    }
  }
  clearNativePointer(v) {
    if(!v)return;
    try{v.win?.clearTimeout?.(v.suppressTimer);}catch(_){}
    v.suppressTimer=null;
    try{
      if(v.view){
        if(typeof v.view._clearPointerAction==='function')v.view._clearPointerAction();
        else{v.view.action=null;v.view.pointerDownPosition=null;v.view._pointerDownTriggered=false;v.view._pointerDownTap=null;}
      }
    }catch(_){}
    try{v.win?.getSelection?.()?.removeAllRanges?.();}catch(_){}
  }
  suppressNativePointer(v,event) {
    if(!v)return;
    try{v.win?.clearTimeout?.(v.suppressTimer);}catch(_){}
    v.suppressTimer=null;
    if(event?.type==='pointerdown'&&(event.pointerType==='mouse'||!event.pointerType)){
      try{if(v.view)v.view._pointerDownTriggered=true;}catch(_){}
      try{if(v.win?.setTimeout)v.suppressTimer=v.win.setTimeout(()=>this.clearNativePointer(v),0);}catch(_){}
    }else{
      this.clearNativePointer(v);
    }
  }
  hookViews(s) {
    if(!s.ready)return;
    const internal=s.reader._internalReader;
    const views=[internal?._primaryView,internal?._secondaryView].filter(Boolean);
    const live=new Set();
    for(const view of views) {
      const w=view._iframeWindow,app=w?.PDFViewerApplication;if(!app?.pdfViewer)continue;
      live.add(w);if(s.views.has(w))continue;
      const v={view,win:w,doc:w.document,app,nodes:new Map(),listeners:[],scheduled:false,suppressTimer:null,themeMenu:null,themeMenuFor:null};s.views.set(w,v);
      const style=v.doc.createElement('style');style.dataset.pageImagesStyle='true';
      style.textContent=this.buildCardCSS();
      v.doc.head.append(style);v.style=style;
      const listen=(target,type,fn,opts)=>{target.addEventListener(type,fn,opts);v.listeners.push(()=>target.removeEventListener(type,fn,opts));};
      const schedule=()=>{this.closeThemeMenu(v);if(v.scheduled)return;v.scheduled=true;w.requestAnimationFrame(()=>{v.scheduled=false;if(this.active)this.render(s,v);});};
      for(const name of ['pagerendered','scalechanging','rotationchanging','updateviewarea']){
        app.eventBus.on(name,schedule);v.listeners.push(()=>app.eventBus.off(name,schedule));
      }
      listen(w,'resize',schedule);
      listen(v.doc,'pointerdown',this.safe(e=>{if(v.themeMenu&&!e.target?.closest?.('.page-image-theme-menu, [data-theme-picker]'))this.closeThemeMenu(v);return this.placeEvent(s,v,e);},s),true);
      listen(v.doc,'mousedown',e=>{if(e.target?.closest?.('.page-image-card, .page-image-theme-menu')||(s.pending&&e.target?.closest?.('.page'))){e.preventDefault();e.stopPropagation();this.clearNativePointer(v);}},true);
      listen(v.doc,'keydown',e=>{if(e.key==='Escape'){this.closeThemeMenu(v);this.cancel(s);}},true);
      listen(v.doc,'paste',e=>this.handlePaste(s,e),true);
      this.render(s,v);
    }
    for(const [w,v] of s.views)if(!live.has(w)){this.unhook(v);s.views.delete(w);}
  }
  async placeEvent(s,v,e) {
    if(!s.pending||e.button!==0)return;
    const page=e.target.closest?.('.page');if(!page)return;
    e.preventDefault();e.stopPropagation();
    this.suppressNativePointer(v,e);
    const index=Number(page.dataset.pageNumber)-1,pv=v.app.pdfViewer.getPageView(index);
    const b=page.getBoundingClientRect(),x=e.clientX-b.left-page.clientLeft,y=e.clientY-b.top-page.clientTop;
    await this.place(s,v,index,x,y);
  }
  async place(s,v,pageIndex,x,y) {
    const pending=s.pending;if(!pending)return;
    const pv=v.app.pdfViewer.getPageView(pageIndex);if(!pv?.viewport)throw new Error('当前 PDF 页面尚未就绪');
    const scale=pv.viewport.scale||1;
    const width=Math.min(260*scale,pv.viewport.width*.42),height=width*pending.height/pending.width+24;
    const screen=this.core.fit(x,y,width,height,pv.viewport);
    const record={id:Services.uuid.generateUUID().toString().replace(/[{}]/g,''),pageIndex,rect:this.core.fromScreen(pv.viewport,screen.x,screen.y,screen.width,screen.height),data:pending.data,caption:pending.caption,theme:DEFAULT_THEME_ID,collapsed:false,deleted:null,created:new Date().toISOString()};
    // Prevent a double click from creating two copies while disk I/O is pending.
    this.cancel(s);
    try{await this.commit(s.store,d=>d.images.push(record));this.notice(s,s.store.renderError?'图片已保存，但显示失败，请重新打开阅读器。':'图片已保存。拖动顶栏移动，拖动右下角缩放；双击可放大。',!!s.store.renderError);}
    catch(e){this.arm(s,pending,pending.caption);throw e;}
    return record.id;
  }
  applyPageZIndex(items) {
    const compare=(a,b)=>(a.p.y-b.p.y)||((a.p.y+a.height)-(b.p.y+b.height))||(a.p.x-b.p.x)||(a.idx-b.idx);
    const collapsed=items.filter(it=>it.record.collapsed).sort(compare);
    const expanded=items.filter(it=>!it.record.collapsed).sort(compare);
    collapsed.forEach((it,rank)=>{it.card.style.zIndex=String(25+rank);});
    expanded.forEach((it,rank)=>{it.card.style.zIndex=String(200+rank);});
  }
  sortRecordsForExport(records) {
    return [...records].sort((a,b)=>(a.pageIndex-b.pageIndex)||(b.rect[3]-a.rect[3])||(b.rect[1]-a.rect[1])||(a.rect[0]-b.rect[0]));
  }
  render(s,v) {
    if(!s.ready||!this.active)return;
    const existing=new Set(),byPage=new Map();
    if(!s.hidden&&!s.store.blocked){
      const list=s.store.data.images;
      for(let idx=0;idx<list.length;idx++){
        const record=list[idx];
        if(record.deleted)continue;
        const pv=v.app.pdfViewer.getPageView(record.pageIndex);if(!pv?.div||!pv.viewport)continue;
        // Only keep cards near the viewport, even for long papers with many images.
        const box=pv.div.getBoundingClientRect();if(box.bottom < -v.win.innerHeight||box.top > v.win.innerHeight*2)continue;
        existing.add(record.id);
        let card=v.nodes.get(record.id);
        if(!card||!card.isConnected){card=this.card(s,v,record.id);pv.div.append(card);v.nodes.set(record.id,card);}
        if(card.dataset.dragging==='true'){card.style.zIndex='400';continue;}
        const p=this.core.toScreen(pv.viewport,record.rect);
        const height=record.collapsed?24:p.height;
        const theme=this.resolveTheme(record.theme);
        Object.assign(card.style,{left:p.x+'px',top:p.y+'px',width:p.width+'px',height:height+'px'});
        card.dataset.theme=theme.id;
        card.dataset.collapsed=String(record.collapsed);card.querySelector('.page-image-title').textContent=record.caption||'图片';
        const pickerBtn=card.querySelector('[data-theme-picker]');if(pickerBtn)pickerBtn.title='切换此图片配色（当前：'+theme.label+'）';
        card.querySelector('[data-collapse]').textContent=record.collapsed?'+':'−';
        const img=card.querySelector('img');if(img.getAttribute('src')!==record.data)img.src=record.data;
        let pageItems=byPage.get(record.pageIndex);
        if(!pageItems){pageItems=[];byPage.set(record.pageIndex,pageItems);}
        pageItems.push({record,card,p,height,idx});
      }
      for(const pageItems of byPage.values())this.applyPageZIndex(pageItems);
    }
    for(const [id,node] of v.nodes)if(!existing.has(id)){node.remove();v.nodes.delete(id);}
  }
  card(s,v,id) {
    const d=v.doc,c=d.createElement('div');c.className='page-image-card';c.dataset.imageId=id;c.setAttribute('role','group');c.setAttribute('aria-label','页内图片');
    const head=d.createElement('div');head.className='page-image-head';
    const title=d.createElement('span');title.className='page-image-title';head.append(title);
    const themeBtn=this.button(d,'',this.safe(()=>this.openThemeMenu(s,v,id,themeBtn),s),'切换此图片配色');
    themeBtn.className='page-image-theme-btn';themeBtn.dataset.themePicker='true';themeBtn.setAttribute('aria-label','切换此图片配色');themeBtn.removeAttribute('style');
    const dot=d.createElement('span');dot.className='page-image-theme-dot';themeBtn.append(dot);head.append(themeBtn);
    const fold=this.button(d,'−',this.safe(()=>this.edit(s,id,i=>i.collapsed=!i.collapsed),s),'折叠或展开图片');fold.dataset.collapse='true';fold.removeAttribute('style');head.append(fold);
    const remove=this.button(d,'×',this.safe(()=>this.remove(s,id),s),'移除图片（可恢复）');remove.removeAttribute('style');head.append(remove);c.append(head);
    const img=d.createElement('img');img.className='page-image-content';img.alt='页内图片，双击放大';img.draggable=false;img.addEventListener('dblclick',()=>this.preview(s,id));c.append(img);
    const handle=d.createElement('button');handle.className='page-image-resize';handle.title='拖动以缩放图片';handle.setAttribute('aria-label','缩放图片');c.append(handle);
    head.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))this.drag(s,v,id,c,e,false);});
    handle.addEventListener('pointerdown',e=>this.drag(s,v,id,c,e,true));
    c.addEventListener('pointerdown',e=>{this.suppressNativePointer(v,e);e.stopPropagation();});
    c.addEventListener('mousedown',e=>{e.preventDefault();e.stopPropagation();this.clearNativePointer(v);});
    c.addEventListener('selectstart',e=>{e.preventDefault();e.stopPropagation();});
    for(const event of ['pointermove','pointerup','pointercancel','click','dblclick','mousemove','mouseup'])c.addEventListener(event,e=>e.stopPropagation());
    return c;
  }
  drag(s,v,id,card,event,resize) {
    if(event.button!==0)return;
    event.preventDefault();event.stopPropagation();
    this.suppressNativePointer(v,event);
    try{v.win?.getSelection?.()?.removeAllRanges?.();}catch(_){}
    const record=s.store.data.images.find(i=>i.id===id);if(!record)return;
    const pv=v.app.pdfViewer.getPageView(record.pageIndex),start=this.core.toScreen(pv.viewport,record.rect);
    const startX=event.clientX,startY=event.clientY;let next={...start};
    const capture=event.currentTarget;capture.setPointerCapture(event.pointerId);card.dataset.dragging='true';card.style.zIndex='400';
    try{v.doc.documentElement.classList.add('page-images-dragging');}catch(_){}
    const move=e=>{
      const dx=e.clientX-startX,dy=e.clientY-startY;
      if(resize){const width=Math.max(65,start.width+dx);next=this.core.fit(start.x,start.y,width,Math.max(48,width/start.width*start.height),pv.viewport);}
      else next=this.core.fit(start.x+dx,start.y+dy,start.width,start.height,pv.viewport);
      Object.assign(card.style,{left:next.x+'px',top:next.y+'px',width:next.width+'px',height:(record.collapsed?24:next.height)+'px'});
      e.preventDefault();e.stopPropagation();
    };
    const done=e=>{
      capture.removeEventListener('pointermove',move);capture.removeEventListener('pointerup',done);capture.removeEventListener('pointercancel',cancel);
      try{capture.releasePointerCapture(event.pointerId);}catch(_){}card.dataset.dragging='false';
      try{v.doc.documentElement.classList.remove('page-images-dragging');}catch(_){}
      this.clearNativePointer(v);
      const value=this.core.fromScreen(pv.viewport,next.x,next.y,next.width,next.height);
      this.safe(()=>this.edit(s,id,i=>i.rect=value),s)();e.stopPropagation();
    };
    const cancel=()=>{capture.removeEventListener('pointermove',move);capture.removeEventListener('pointerup',done);capture.removeEventListener('pointercancel',cancel);card.dataset.dragging='false';try{v.doc.documentElement.classList.remove('page-images-dragging');}catch(_){}this.clearNativePointer(v);this.render(s,v);};
    capture.addEventListener('pointermove',move);capture.addEventListener('pointerup',done);capture.addEventListener('pointercancel',cancel);
  }
  async edit(s,id,fn){await this.commit(s.store,d=>{const i=d.images.find(i=>i.id===id);if(!i)throw new Error('图片已不存在');fn(i);i.updated=new Date().toISOString();});}
  async remove(s,id) {
    if(!Services.prompt.confirm(this.getWindow(),'移除页内图片','从页面移除这张图片？可以通过“图片 → 恢复上一张”恢复。'))return;
    await this.edit(s,id,i=>i.deleted=new Date().toISOString());this.notice(s,'图片已移除，可用“恢复上一张”恢复。');
  }
  async restore(s) {
    const removed=s.store.data.images.filter(i=>i.deleted).sort((a,b)=>b.deleted.localeCompare(a.deleted))[0];
    if(!removed){this.notice(s,'没有可恢复的图片');return;}
    await this.edit(s,removed.id,i=>i.deleted=null);await s.reader.navigate({pageIndex:removed.pageIndex});this.notice(s,'图片已恢复');
  }
  preview(s,id) {
    const record=s.store.data.images.find(i=>i.id===id);if(!record)return;
    const d=s.reader._iframeWindow.document,modal=d.createElement('div');
    modal.dataset.pageImagesPreview='true';modal.setAttribute('role','dialog');modal.setAttribute('aria-label','查看图片与说明');
    modal.style.cssText='position:fixed;inset:0;z-index:100001;background:#000a;display:flex;align-items:center;justify-content:center;';
    const inner=d.createElement('div');inner.style.cssText='background:Canvas;color:CanvasText;padding:16px;border-radius:10px;max-width:86vw;max-height:88vh;overflow:auto;';
    const img=d.createElement('img');img.src=record.data;img.style.cssText='display:block;max-width:80vw;max-height:65vh;object-fit:contain;';inner.append(img);
    const label=d.createElement('label');label.textContent='图片说明';label.style.display='block';
    const caption=d.createElement('textarea');caption.value=record.caption;caption.maxLength=1000;caption.rows=2;caption.style.cssText='display:block;width:100%;min-width:320px;box-sizing:border-box;margin:8px 0;';label.append(caption);inner.append(label);
    let selectedTheme=this.resolveTheme(record.theme).id;
    const themeBox=d.createElement('div');themeBox.dataset.pageImagesPreviewThemes='true';themeBox.style.cssText='margin:8px 0 12px;max-width:680px;';
    const themeCap=d.createElement('div');themeCap.textContent='卡片配色';themeCap.style.cssText='font-size:12px;font-weight:600;margin-bottom:6px;';
    themeBox.append(themeCap);
    const previewThemeBtns=new Map();
    const syncPreviewThemes=()=>{
      for(const [tid,btn] of previewThemeBtns){
        const t=CARD_THEME_MAP[tid],active=tid===selectedTheme;
        btn.setAttribute('aria-pressed',active?'true':'false');
        btn.style.border=active?`2px solid ${t.border}`:'1px solid #cbd5e1';
        btn.style.fontWeight=active?'700':'500';
      }
    };
    CARD_THEME_GROUPS.forEach((grp,gIdx)=>{
      const grpLabel=d.createElement('div');grpLabel.textContent=grp.title;
      grpLabel.style.cssText='font-size:11px;font-weight:600;opacity:.72;margin:'+(gIdx>0?'8px':'2px')+' 0 5px;';
      const themeRow=d.createElement('div');themeRow.style.cssText='display:flex;flex-wrap:wrap;gap:6px;';
      for(const t of CARD_THEMES.filter(item=>item.group===grp.key)){
        const pb=this.button(d,'',()=>{selectedTheme=t.id;syncPreviewThemes();},'选择「'+t.label+'」配色');
        pb.dataset.pageImagesPreviewTheme=t.id;
        pb.style.cssText='display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:6px;background:Canvas;color:CanvasText;cursor:pointer;font:500 12px/1.3 system-ui,sans-serif;';
        const sw=this.buildThemeSwatch(d,t,true);
        const lb=d.createElement('span');lb.textContent=t.label;
        pb.append(sw,lb);themeRow.append(pb);previewThemeBtns.set(t.id,pb);
      }
      themeBox.append(grpLabel,themeRow);
    });
    syncPreviewThemes();inner.append(themeBox);
    inner.append(this.button(d,'保存说明',this.safe(async()=>{await this.edit(s,id,i=>{i.caption=caption.value;i.theme=selectedTheme;});modal.remove();},s)),this.button(d,'关闭',()=>modal.remove()));
    modal.append(inner);modal.addEventListener('click',e=>{if(e.target===modal)modal.remove();});modal.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();modal.remove();}});d.body.append(modal);caption.focus();
  }
  async exportData(s) {
    const path=await this.picker('导出本 PDF 的图片备份',true,'*.json');if(!path)return;
    await s.store.queue;await this.io.writeUTF8(path,JSON.stringify(s.store.data,null,2),{tmpPath:path+'.tmp'});this.notice(s,'图片备份已导出（包含图片和位置）');
  }
  async exportPDF(s) {
    if(s.exporting){this.notice(s,'正在导出，请稍候…');return;}
    const name=this.paths.filename(s.store.pdfPath).replace(/\.pdf$/i,'')+'_含图片.pdf';
    const path=await this.picker('导出 PDF（含图片与原生批注）',true,'*.pdf',name);if(!path)return;
    return this.exportPDFTo(s,path);
  }
  async exportPDFTo(s,path) {
    if(s.exporting)throw new Error('此 PDF 正在导出');
    const source=Zotero.File.pathToFile(s.store.pdfPath),target=Zotero.File.pathToFile(path);
    source.normalize();target.normalize();
    if(source.equals(target)||source.path.toLowerCase()===target.path.toLowerCase())throw new Error('请选择新文件，不能覆盖原 PDF');
    if(!/\.pdf$/i.test(path))throw new Error('导出文件名必须以 .pdf 结尾');
    const managed=this.paths.join(Zotero.DataDirectory.dir,'storage').replace(/\\/g,'/').toLowerCase()+'/';
    if(target.path.replace(/\\/g,'/').toLowerCase().startsWith(managed))throw new Error('请保存到文献库 storage 文件夹以外的位置');
    const token=Services.uuid.generateUUID().toString().replace(/[{}]/g,'');
    const temp=this.paths.join(this.directory,'export-'+token+'.pdf');
    const tempOutput=path+'.page-images-'+token+'.tmp';
    s.exporting=true;this.notice(s,'正在导出图片与批注…');
    try {
      await s.store.queue;
      if(s.store.blocked||await this.md5File(s.store.pdfPath)!==s.store.data.pdfMD5)throw new Error('原 PDF 已变化，请重新打开阅读器后核对图片位置');
      const records=this.sortRecordsForExport(this.core.copy(s.store.data.images.filter(i=>!i.deleted)));
      // Zotero's normal export includes native annotations. transfer=false is
      // essential: transfer=true would erase the library's annotation items.
      const annotations=await Zotero.PDFWorker.export(s.reader.itemID,temp,true,undefined,false);
      const bytes=await this.io.read(temp);
      const pdf=await this.pdfLib.PDFDocument.load(bytes,{updateMetadata:false});
      const pages=pdf.getPages();
      for(const record of records){
        const page=pages[record.pageIndex];if(!page)throw new Error('图片页码超出 PDF 范围');
        const [x,y,right,top]=record.rect,width=right-x,height=top-y;
        const card=await this.exportCard(s,record,width,height);
        const embedded=await pdf.embedPng(card);
        page.drawImage(embedded,{x,y,width,height});
      }
      const result=await pdf.save();
      // Build the complete file before replacing the chosen destination.
      await this.io.write(path,result,{tmpPath:tempOutput});
      const report={path,images:records.length,annotations:annotations||0,pages:pages.length,bytes:result.length};
      this.notice(s,`已导出 ${records.length} 张图片及原生批注：${this.paths.filename(path)}`);
      return report;
    }finally{
      s.exporting=false;
      for(const ownTemp of [temp,tempOutput])try{await this.io.remove(ownTemp,{ignoreAbsent:true});}catch(e){Zotero.logError(e);}
    }
  }
  async exportCard(s,record,width,height) {
    const theme=this.resolveTheme(record.theme);
    const w=s.reader._iframeWindow,canvas=w.document.createElement('canvas');
    const scale=Math.min(3,4096/Math.max(width,height));
    canvas.width=Math.max(1,Math.ceil(width*scale));canvas.height=Math.max(1,Math.ceil(height*scale));
    const ctx=canvas.getContext('2d');ctx.scale(scale,scale);
    ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);
    const header=Math.min(18,height*.25),pad=Math.min(4,width*.05,height*.05);
    ctx.fillStyle=theme.header;ctx.fillRect(0,0,width,header);
    if(theme.divider!==theme.header){ctx.fillStyle=theme.divider;ctx.fillRect(0,header-.7,width,.7);}
    ctx.fillStyle=theme.text;ctx.font=`700 ${Math.min(9.5,header*.65)}px "SimHei","Microsoft YaHei","PingFang SC",sans-serif`;ctx.textBaseline='middle';
    let caption=(record.caption||'图片').replace(/\s+/g,' ');
    while(caption.length>1&&ctx.measureText(caption+'…').width>width-pad*2)caption=caption.slice(0,-1);
    if(caption!==(record.caption||'图片').replace(/\s+/g,' '))caption+='…';
    ctx.fillText(caption,pad,header/2);
    const img=new w.Image();img.src=record.data;await img.decode();
    const factor=Math.min((width-pad*2)/img.naturalWidth,(height-header-pad*2)/img.naturalHeight);
    const iw=img.naturalWidth*factor,ih=img.naturalHeight*factor;
    ctx.drawImage(img,(width-iw)/2,header+(height-header-ih)/2,iw,ih);
    ctx.strokeStyle=theme.border;ctx.lineWidth=1.2;ctx.strokeRect(.6,.6,width-1.2,height-1.2);
    return canvas.toDataURL('image/png');
  }
  async importData(s) {
    const path=await this.picker('导入本 PDF 的图片备份',false,'*.json');if(!path)return;
    const stat=await this.io.stat(path);if(stat.size>this.core.MAX_FILE)throw new Error('备份文件超过 80 MB');
    const incoming=this.core.validate(JSON.parse(await this.io.readUTF8(path)),s.store.identity);
    if(incoming.pdfMD5!==s.store.data.pdfMD5)throw new Error('备份与当前 PDF 内容不一致');
    await this.commit(s.store,d=>{for(const image of incoming.images)if(!d.images.some(i=>i.id===image.id))d.images.push(image);});this.notice(s,'备份已合并；已有图片保留。');
  }
  unhook(v) {
    this.closeThemeMenu(v);
    try{v.win?.clearTimeout?.(v.suppressTimer);}catch(_){}
    v.suppressTimer=null;
    for(const fn of v.listeners)try{fn();}catch(_){}
    for(const n of v.nodes.values())try{n.remove();}catch(_){}
    try{v.style?.remove();v.doc.documentElement.classList.remove('page-images-placing','page-images-dragging');}catch(_){}
  }
  detach(s) {
    for(const v of s.views.values())this.unhook(v);
    try{
      const d=s.reader._iframeWindow.document;
      d.removeEventListener('keydown',s.onEscape,true);d.removeEventListener('paste',s.onPaste,true);
      s.reader._iframeWindow.clearTimeout(s.toastTimer);s.panel?.remove();s.panel=null;s.toast?.remove();d.querySelectorAll('[data-page-images-preview]').forEach(n=>n.remove());
    }catch(_){}
  }
  async stop() {
    this.active=false;(this.timerHost||this.win||globalThis)?.clearInterval?.(this.timer);this.timer=null;this.timerHost=null;
    try{this.comments?.stop();}catch(e){Zotero.logError(e);}
    this.comments=null;
    Zotero.Reader.unregisterEventListener('renderToolbar',this.onToolbar);
    for(const s of this.sessions.values())this.detach(s);this.sessions.clear();
    for(const node of this.nodes)try{node.remove();}catch(_){}this.nodes.clear();
    await Promise.allSettled([...this.pendingWrites]);
  }
};
