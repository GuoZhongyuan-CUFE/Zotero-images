/* Geometry and on-disk validation shared by the reader and regression tests. */
var PageImagesCore = (() => {
  const MAX_BYTES = 12 * 1024 * 1024;
  const MAX_FILE = 80 * 1024 * 1024;
  const THEMES = new Set(['cobalt', 'teal', 'ink', 'navy', 'indigo', 'wine', 'z-yellow', 'z-red', 'z-green', 'z-blue', 'z-purple', 'z-magenta', 'z-orange', 'z-gray']);
  const copy = value => JSON.parse(JSON.stringify(value));
  function rect(values) {
    if (!Array.isArray(values) || values.length !== 4 || !values.every(n=>Number.isFinite(n)&&Math.abs(n)<1000000)) throw new Error('图片位置无效');
    const [a,b,c,d] = values;
    const r = [Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d)];
    if (r[2]-r[0] < 2 || r[3]-r[1] < 2) throw new Error('图片尺寸过小');
    return r;
  }
  function fromScreen(viewport, x, y, width, height) {
    return rect([...viewport.convertToPdfPoint(x,y), ...viewport.convertToPdfPoint(x+width,y+height)]);
  }
  function toScreen(viewport, value) {
    // The PDF view runs in a content compartment. Pass only scalar arguments;
    // handing it a privileged array triggers Gecko's cross-compartment guard.
    const a=viewport.convertToViewportPoint(value[0],value[1]);
    const b=viewport.convertToViewportPoint(value[2],value[3]);
    const r=[a[0],a[1],b[0],b[1]];
    return {x:Math.min(r[0],r[2]),y:Math.min(r[1],r[3]),width:Math.abs(r[2]-r[0]),height:Math.abs(r[3]-r[1])};
  }
  function fit(x,y,width,height,bounds) {
    const scale = Math.min(1,bounds.width/width,bounds.height/height);
    width *= scale; height *= scale;
    return {x:Math.max(0,Math.min(x,bounds.width-width)), y:Math.max(0,Math.min(y,bounds.height-height)),width,height};
  }
  function imageURL(data) {
    if (typeof data !== 'string' || data.length > MAX_BYTES*1.4 || !/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(data)) throw new Error('仅接受有效的 PNG 图片数据（不超过 12 MB）');
    if (!data.startsWith('data:image/png;base64,iVBORw0KGgo')) throw new Error('PNG 文件标头无效');
    return data;
  }
  function validate(raw, identity) {
    if (!raw || raw.schema !== 1 || raw.libraryID !== identity.libraryID || raw.key !== identity.key || !/^[a-f0-9]{32}$/.test(raw.pdfMD5 || '') || !Array.isArray(raw.images) || raw.images.length > 100) throw new Error('备份格式或 PDF 附件身份不匹配');
    const result = copy(raw), ids = new Set();
    for (const i of result.images) {
      if (!/^[a-zA-Z0-9-]{8,80}$/.test(i.id) || ids.has(i.id)) throw new Error('图片标识重复或无效');
      ids.add(i.id);
      if (!Number.isInteger(i.pageIndex) || i.pageIndex < 0 || i.pageIndex > 100000) throw new Error('图片页码无效');
      i.rect = rect(i.rect); imageURL(i.data);
      i.caption = String(i.caption || '').slice(0,1000);
      i.collapsed = !!i.collapsed;
      if (typeof i.theme === 'string' && THEMES.has(i.theme)) i.theme = i.theme;
      else delete i.theme;
      i.deleted = typeof i.deleted === 'string' ? i.deleted : null;
    }
    return result;
  }
  return {MAX_BYTES,MAX_FILE,copy,rect,toScreen,fromScreen,fit,imageURL,validate};
})();
if (typeof module !== 'undefined') module.exports = PageImagesCore;
