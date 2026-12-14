const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const {JSDOM}=require('jsdom');
const C=require('../extension/core.js');
const checks=[];
async function test(name,fn){try{await fn();checks.push({name,pass:true});}catch(e){checks.push({name,pass:false,error:e.stack});}}
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jfRkAAAAASUVORK5CYII=';
const identity={libraryID:1,key:'ABCD1234'};
const sample=()=>({schema:1,...identity,pdfMD5:'a'.repeat(32),images:[{id:'image-1234',pageIndex:0,rect:[10,500,210,650],data:png,caption:'sample',collapsed:false,deleted:null}]});
function viewport(scale=1,angle=0){
  // PDF bottom-left coordinates -> CSS top-left coordinates; explicit independent transforms.
  const funcs={0:([x,y])=>[x*scale,(800-y)*scale],90:([x,y])=>[y*scale,x*scale],180:([x,y])=>[(600-x)*scale,y*scale],270:([x,y])=>[(800-y)*scale,(600-x)*scale]};
  const inv={0:([x,y])=>[x/scale,800-y/scale],90:([x,y])=>[y/scale,x/scale],180:([x,y])=>[600-x/scale,y/scale],270:([x,y])=>[600-y/scale,800-x/scale]};
  return {width:(angle%180?800:600)*scale,height:(angle%180?600:800)*scale,scale,rotation:angle,convertToPdfPoint:(x,y)=>inv[angle]([x,y]),convertToViewportPoint:(x,y)=>funcs[angle]([x,y]),convertToViewportRectangle:r=>[...funcs[angle](r.slice(0,2)),...funcs[angle](r.slice(2))]};
}
const main=new JSDOM('<body><div class="toolbar"><div class="end"></div></div></body>',{pretendToBeVisual:true});
const pdf=new JSDOM('<head></head><body><div class="page" data-page-number="1"></div></body>',{pretendToBeVisual:true});
const files=new Map(),listeners=new Map(),errors=[];let failWrite=false;
const io={makeDirectory:async()=>{},exists:async p=>files.has(p),stat:async p=>({size:Buffer.byteLength(files.get(p)||'')}),readUTF8:async p=>{if(!files.has(p))throw new Error('Not found');return files.get(p);},writeUTF8:async(p,s,opts)=>{await new Promise(r=>setTimeout(r,2));if(failWrite){failWrite=false;throw new Error('disk full');}if(opts?.backupFile&&files.has(p))files.set(opts.backupFile,files.get(p));files.set(p,s);}};
const item={...identity,getFilePathAsync:async()=>'/library/original.pdf'};
const page=pdf.window.document.querySelector('.page');page.getBoundingClientRect=()=>({top:0,bottom:800,left:0,right:600});
const pv={div:page,viewport:viewport()};
const eventBus={on:(n,f)=>{if(!listeners.has(n))listeners.set(n,new Set());listeners.get(n).add(f);},off:(n,f)=>listeners.get(n)?.delete(f)};
pdf.window.PDFViewerApplication={pdfViewer:{getPageView:i=>i===0?pv:null},eventBus};
const reader={_type:'pdf',_item:item,itemID:100,_iframeWindow:main.window,_initPromise:Promise.resolve(),_internalReader:{_primaryView:{_iframeWindow:pdf.window}},navigate:async()=>{}};
const Z={DataDirectory:{dir:'/data'},getMainWindow:()=>main.window,Reader:{_readers:[reader],registerEventListener:()=>{},unregisterEventListener:()=>{}},Utilities:{Internal:{md5Async:async()=>item.hash||'a'.repeat(32)}},logError:e=>errors.push(String(e))};
const context={Zotero:Z,Services:{uuid:{generateUUID:()=>({toString:()=>crypto.randomUUID()})},prompt:{confirm:()=>true}},IOUtils:io,PathUtils:{join:path.posix.join,filename:path.posix.basename},Components:{}};
vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../extension/images.js'),'utf8'),context);
const plugin=new context.PageImages({id:'test',core:C});
(async()=>{
await test('PDF/CSS coordinate round-trip at four rotations and five zoom levels',()=>{
 for(const a of [0,90,180,270])for(const z of [.25,.8,1,1.75,4]){
  const v=viewport(z,a),r=[23,60,240,700],p=C.toScreen(v,r),back=C.fromScreen(v,p.x,p.y,p.width,p.height);
  back.forEach((x,i)=>assert.ok(Math.abs(x-r[i])<1e-8));
 }
 assert.deepEqual(C.toScreen(viewport(),[20,500,220,700]),{x:20,y:100,width:200,height:200});
});
await test('Oversize images and edge placement stay within page',()=>{
 for(const x of [-100,100,600,9999])for(const y of [-90,100,800,9999]){
  const r=C.fit(x,y,900,1600,{width:600,height:800});assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=600&&r.y+r.height<=800);
 }
});
await test('Reject malformed backup, foreign attachment, executable/remote image URLs and duplicates',()=>{
 for(const mutate of [d=>d.schema=5,d=>d.key='FOREIGN1',d=>d.images[0].data='https://example.com/a.png',d=>d.images[0].data='data:image/svg+xml;base64,abc=',d=>d.images[0].rect=[0,0,Infinity,3],d=>d.images[0].pageIndex=-1,d=>d.images.push({...d.images[0]}),d=>d.images[0].id='../escape']){
  const d=sample();mutate(d);assert.throws(()=>C.validate(d,identity));
 }
 assert.equal(C.validate(sample(),identity).images.length,1);
});
await test('Plugin starts and attaches toolbar, view events and session without editing PDF',async()=>{
 await plugin.start();for(let i=0;i<20&&!plugin.sessions.get(reader)?.ready;i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(plugin.sessions.get(reader).ready,true);assert.equal(main.window.document.querySelectorAll('[data-page-images-toolbar]').length,1);
 assert.ok([...listeners.values()].every(s=>s.size===1));assert.equal(files.size,0);
});
const session=plugin.sessions.get(reader);
await test('Placement cancels native events synchronously and writes a single PNG record',async()=>{
 plugin.arm(session,{data:png,width:640,height:320},'test');
 const evt=new pdf.window.MouseEvent('pointerdown',{bubbles:true,cancelable:true,button:0,clientX:500,clientY:740});page.dispatchEvent(evt);
 assert.equal(evt.defaultPrevented,true);assert.equal(session.pending,null);
 await session.store.queue;assert.equal(session.store.data.images.length,1);assert.equal(page.querySelectorAll('.page-image-card').length,1);
 const p=C.toScreen(pv.viewport,session.store.data.images[0].rect);assert.ok(p.x+p.width<=600&&p.y+p.height<=800);
});
const id=session.store.data.images[0]?.id;
await test('Concurrent edits are serialized without losing either caption or geometry',async()=>{
 await Promise.all([plugin.edit(session,id,i=>i.caption='changed'),plugin.edit(session,id,i=>i.rect=[40,100,240,250])]);
 const r=session.store.data.images[0];assert.equal(r.caption,'changed');assert.deepEqual(Array.from(r.rect),[40,100,240,250]);
 assert.ok(files.has(session.store.path+'.bak'));
});
await test('Disk failure leaves last saved state and restores displayed position',async()=>{
 const before=JSON.stringify(session.store.data);page.querySelector('.page-image-card').style.left='999px';failWrite=true;await assert.rejects(plugin.edit(session,id,i=>i.caption='lost'),/disk full/);
 assert.equal(JSON.stringify(session.store.data),before);
 assert.equal(page.querySelector('.page-image-card').style.left,'40px');
 await plugin.edit(session,id,i=>i.caption='recovered');assert.equal(session.store.data.images[0].caption,'recovered');
});
await test('Fold, unfold and visibility toggle do not discard the stored full-size rectangle',async()=>{
 const rect=JSON.stringify(session.store.data.images[0].rect);
 await plugin.edit(session,id,i=>i.collapsed=true);assert.equal(page.querySelector('.page-image-card').style.height,'24px');
 await plugin.edit(session,id,i=>i.collapsed=false);assert.equal(page.querySelector('.page-image-card').style.height,'150px');
 session.hidden=true;plugin.refreshStore(session.store);assert.equal(page.querySelectorAll('.page-image-card').length,0);
 session.hidden=false;plugin.refreshStore(session.store);assert.equal(page.querySelectorAll('.page-image-card').length,1);assert.equal(JSON.stringify(session.store.data.images[0].rect),rect);
});
await test('Move and resize pointer interactions persist PDF coordinates',async()=>{
 for(const resize of [false,true]){
  const card=page.querySelector('.page-image-card'),handle=card.querySelector(resize?'.page-image-resize':'.page-image-head');
  handle.setPointerCapture=()=>{};handle.releasePointerCapture=()=>{};
  const e={button:0,clientX:100,clientY:100,currentTarget:handle,pointerId:1,preventDefault:()=>{},stopPropagation:()=>{}};
  plugin.drag(session,session.views.get(pdf.window),id,card,e,resize);
  handle.dispatchEvent(new pdf.window.MouseEvent('pointermove',{clientX:130,clientY:120}));
  handle.dispatchEvent(new pdf.window.MouseEvent('pointerup',{clientX:130,clientY:120}));await session.store.queue;
 }
 assert.deepEqual(Array.from(session.store.data.images[0].rect),[70,57.5,300,230]);
});
await test('Soft removal and restore preserve image bytes and annotations',async()=>{
 await plugin.remove(session,id);assert.equal(page.querySelectorAll('.page-image-card').length,0);assert.equal(session.store.data.images[0].data,png);
 await plugin.restore(session);assert.equal(page.querySelectorAll('.page-image-card').length,1);
});
await test('Rescaling and rotation update placement without altering stored coordinates',async()=>{
 const before=JSON.stringify(session.store.data.images[0].rect);
 for(const a of [0,90,180,270]){pv.viewport=viewport(2,a);plugin.refreshStore(session.store);const p=C.toScreen(pv.viewport,session.store.data.images[0].rect);assert.equal(page.querySelector('.page-image-card').style.left,p.x+'px');}
 assert.equal(JSON.stringify(session.store.data.images[0].rect),before);pv.viewport=viewport();
});
await test('Caption HTML is displayed as text, not markup',async()=>{
 await plugin.edit(session,id,i=>i.caption='<img src=x onerror=alert(1)>');const title=page.querySelector('.page-image-title');assert.equal(title.children.length,0);assert.ok(title.textContent.includes('<img'));
});
await test('Backup export preserves image bytes; import merges without overwriting existing records',async()=>{
 const picker=plugin.picker;plugin.picker=async()=>'/backup.json';await plugin.exportData(session);
 const exported=JSON.parse(files.get('/backup.json'));assert.equal(exported.images[0].data,png);
 exported.images[0].caption='must not overwrite';exported.images.push({...exported.images[0],id:'imported-1234'});files.set('/backup.json',JSON.stringify(exported));
 await plugin.importData(session);assert.equal(session.store.data.images.length,2);assert.notEqual(session.store.data.images[0].caption,'must not overwrite');
 await plugin.importData(session);assert.equal(session.store.data.images.length,2);
 await plugin.edit(session,'imported-1234',i=>i.deleted=new Date().toISOString());plugin.picker=picker;
});
await test('Wrong-PDF backup import fails before changing the saved state',async()=>{
 const before=JSON.stringify(session.store.data),picker=plugin.picker;plugin.picker=async()=>'/wrong.json';const wrong=C.copy(session.store.data);wrong.pdfMD5='f'.repeat(32);files.set('/wrong.json',JSON.stringify(wrong));
 await assert.rejects(plugin.importData(session),/PDF/);assert.equal(JSON.stringify(session.store.data),before);plugin.picker=picker;
});
await test('Placing mode Escape cancellation leaves no added image',async()=>{
 const before=session.store.data.images.length;plugin.arm(session,{data:png,width:10,height:10},'cancel');
 pdf.window.document.dispatchEvent(new pdf.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
 assert.equal(session.pending,null);assert.equal(session.store.data.images.length,before);assert.equal(pdf.window.document.documentElement.classList.contains('page-images-placing'),false);
 plugin.arm(session,{data:png,width:10,height:10},'cancel from toolbar');
 main.window.document.dispatchEvent(new main.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(session.pending,null);
});
await test('Post-save display failure does not re-arm placement or duplicate a saved image',async()=>{
 const render=plugin.render;plugin.render=()=>{throw new Error('simulated content compartment failure');};
 const n=session.store.data.images.length;plugin.arm(session,{data:png,width:10,height:10},'display failure');
 const added=await plugin.place(session,session.views.get(pdf.window),0,20,50);
 assert.equal(session.pending,null);assert.equal(session.store.data.images.length,n+1);assert.ok(session.store.renderError);
 plugin.render=render;await plugin.edit(session,added,i=>i.deleted=new Date().toISOString());
});
await test('Repeated reader scan does not duplicate toolbar or event handlers',()=>{
 for(let i=0;i<20;i++)plugin.scan();assert.equal(main.window.document.querySelectorAll('[data-page-images-toolbar]').length,1);assert.ok([...listeners.values()].every(s=>s.size===1));
});
await test('Restart restores saved images and removes all previous UI and listeners',async()=>{
 await plugin.stop();assert.equal(main.window.document.querySelectorAll('[data-page-images-toolbar]').length,0);assert.equal(page.querySelectorAll('.page-image-card').length,0);assert.ok([...listeners.values()].every(s=>s.size===0));
 plugin.stores.clear();await plugin.start();for(let i=0;i<20&&!plugin.sessions.get(reader)?.ready;i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(page.querySelectorAll('.page-image-card').length,1);assert.equal(plugin.sessions.get(reader).store.data.images[0].id,id);
});
const P=require('pdf-lib');plugin.pdfLib=P;
let sourceBytes;let exportCalls=0,atomicOptions;
io.read=async p=>new Uint8Array(files.get(p));
io.write=async(p,bytes,opts)=>{if(failWrite){failWrite=false;throw new Error('disk full');}atomicOptions=opts;files.set(p,Buffer.from(bytes));};
io.remove=async p=>files.delete(p);
Z.File={pathToFile:p=>({path:path.posix.resolve(p),normalize(){},equals(other){return this.path.toLowerCase()===other.path.toLowerCase();}})};
Z.PDFWorker={export:async(id,p,priority,password,transfer)=>{assert.equal(transfer,false);exportCalls++;files.set(p,Buffer.from(sourceBytes));return 3;}};
const exportSession=plugin.sessions.get(reader);plugin.exportCard=async()=>png;
await test('PDF export embeds hidden/collapsed images and preserves pages and native annotation export mode',async()=>{
 const source=await P.PDFDocument.create();source.addPage([600,800]).drawText('original selectable text');sourceBytes=await source.save();
 exportSession.hidden=true;await plugin.edit(exportSession,id,i=>i.collapsed=true);
 const result=await plugin.exportPDFTo(exportSession,'/out/test.pdf');
 const output=await P.PDFDocument.load(files.get('/out/test.pdf'));
 assert.equal(output.getPageCount(),1);assert.equal(result.images,1);assert.equal(result.annotations,3);assert.equal(result.pages,1);
 assert.ok(output.getPage(0).node.Resources().lookup(P.PDFName.of('XObject')).keys().length>0);
 assert.ok(atomicOptions.tmpPath.includes('.page-images-'));assert.equal(files.has(exportSession.store.pdfPath),false);
 assert.equal([...files.keys()].filter(k=>k.startsWith('/data/page-image-notes/export-')).length,0);
});
await test('PDF export refuses original path, managed-library destination and changed original',async()=>{
 const n=exportCalls;
 await assert.rejects(plugin.exportPDFTo(exportSession,exportSession.store.pdfPath),/原 PDF/);
 await assert.rejects(plugin.exportPDFTo(exportSession,'/data/storage/OTHER/document.pdf'),/storage/);
 item.hash='c'.repeat(32);await assert.rejects(plugin.exportPDFTo(exportSession,'/out/changed.pdf'),/PDF/);delete item.hash;
 assert.equal(exportCalls,n);assert.equal(files.has('/out/changed.pdf'),false);
});
await test('PDF export failure preserves existing output and cleans owned temporary file',async()=>{
 files.set('/out/existing.pdf',Buffer.from('previous output'));failWrite=true;
 await assert.rejects(plugin.exportPDFTo(exportSession,'/out/existing.pdf'),/disk full/);
 assert.equal(files.get('/out/existing.pdf').toString(),'previous output');assert.equal(exportSession.exporting,false);
 assert.equal([...files.keys()].filter(k=>k.startsWith('/data/page-image-notes/export-')).length,0);
});
await test('Changed PDF fingerprint blocks drawing and saving while preserving data',async()=>{
 await plugin.stop();plugin.stores.clear();item.hash='b'.repeat(32);await plugin.start();for(let i=0;i<20&&!plugin.sessions.get(reader)?.ready;i++)await new Promise(r=>setTimeout(r,5));
 const s=plugin.sessions.get(reader);assert.equal(s.store.blocked,true);assert.equal(page.querySelectorAll('.page-image-card').length,0);assert.equal(s.store.data.images[0].id,id);
 await assert.rejects(plugin.commit(s.store,()=>{}),/PDF/);
});
await plugin.stop();main.window.close();pdf.window.close();
const report={time:new Date().toISOString(),environment:'Node + jsdom; Gecko clipboard/file picker/native Zotero UI still require integration testing',checks,passed:checks.filter(c=>c.pass).length,failed:checks.filter(c=>!c.pass).length};
fs.writeFileSync(path.join(__dirname,'../test-results.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));process.exitCode=report.failed?1:0;
})();
