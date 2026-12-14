var PageImagesPlugin;
async function startup({id,version,rootURI}) {
  await Zotero.initializationPromise;
  const win = Zotero.getMainWindow();
  const scope = {
    Zotero,
    Services,
    ChromeUtils,
    Components,
    IOUtils: typeof IOUtils !== 'undefined' ? IOUtils : win?.IOUtils,
    PathUtils: typeof PathUtils !== 'undefined' ? PathUtils : win?.PathUtils,
    setInterval: typeof setInterval !== 'undefined' ? setInterval : win?.setInterval?.bind(win),
    clearInterval: typeof clearInterval !== 'undefined' ? clearInterval : win?.clearInterval?.bind(win),
  };
  Services.scriptloader.loadSubScript(rootURI+'core.js',scope,'UTF-8');
  Services.scriptloader.loadSubScript(rootURI+'pdf-lib.js',scope,'UTF-8');
  Services.scriptloader.loadSubScript(rootURI+'images.js',scope,'UTF-8');
  Services.scriptloader.loadSubScript(rootURI+'comment-images.js',scope,'UTF-8');
  PageImagesPlugin = new scope.PageImages({id,version,rootURI,core:scope.PageImagesCore,pdfLib:scope.PageImagesPDFLib,commentImagesClass:scope.PageImagesComments});
  Zotero.PageImages = PageImagesPlugin;
  await PageImagesPlugin.start();
}
async function shutdown() {
  await PageImagesPlugin?.stop();
  if (Zotero.PageImages === PageImagesPlugin) delete Zotero.PageImages;
  PageImagesPlugin = undefined;
}
function onMainWindowLoad({window}) {
  if (PageImagesPlugin) PageImagesPlugin.setWindow(window);
}
function onMainWindowUnload({window}) {
  if (PageImagesPlugin && PageImagesPlugin.win === window) {
    PageImagesPlugin.win = Zotero.getMainWindow();
  }
}
function install() {}
function uninstall() {}
