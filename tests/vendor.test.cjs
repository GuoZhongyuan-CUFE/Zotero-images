// Exercise the exact vendored script, not only npm's CommonJS entry point.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const scope = {setTimeout, clearTimeout, Uint8Array, ArrayBuffer};
vm.createContext(scope);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../extension/pdf-lib.js'), 'utf8'), scope);
(async () => {
  const PDF = scope.PageImagesPDFLib.PDFDocument;
  const pdf = await PDF.create();
  const page = pdf.addPage();
  page.setSize(200, 300);
  const image = await pdf.embedPng('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jfRkAAAAASUVORK5CYII=');
  page.drawImage(image, {x: 10, y: 20, width: 30, height: 40});
  const bytes = await pdf.save();
  const result = await PDF.load(bytes);
  assert.equal(result.getPageCount(), 1);
  assert.equal(result.getPage(0).getWidth(), 200);
  assert.equal(result.getPage(0).getHeight(), 300);
  console.log('Bundled pdf-lib: image embed / save / reload passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
