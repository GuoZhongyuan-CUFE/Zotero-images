// Reproduce the Zotero script-loader wrapper from the locked upstream package.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const upstream = path.dirname(require.resolve('pdf-lib/package.json'));
const version = require(path.join(upstream, 'package.json')).version;
assert.equal(version, '1.17.1');
const normalize = text => text.replace(/\r\n/g, '\n');
const source = normalize(fs.readFileSync(path.join(upstream, 'dist/pdf-lib.min.js'), 'utf8'));
const wrapper = `/* pdf-lib ${version}, MIT; see PDF-LIB-LICENSE.txt */\nvar PageImagesPDFLib=(function(){var exports={},module={exports};\n${source}\nreturn module.exports;})();\n`;
const license = normalize(fs.readFileSync(path.join(upstream, 'LICENSE.md'), 'utf8'));
const notices = [];
for (const [dependency, names] of [
  ['@pdf-lib/standard-fonts', ['LICENSE.md']],
  ['@pdf-lib/upng', ['LICENSE']],
  ['pako', ['LICENSE']],
  ['tslib', ['LICENSE.txt', 'CopyrightNotice.txt']],
]) {
  const directory = dependency === 'tslib' ? path.dirname(require.resolve('tslib')) : path.dirname(require.resolve(`${dependency}/package.json`));
  notices.push(`=== ${dependency} ===\n` + names.map(name => normalize(fs.readFileSync(path.join(directory, name), 'utf8'))).join('\n'));
}
const zlibFile = path.join(path.dirname(require.resolve('pako/package.json')), 'lib/zlib/inflate.js');
const zlibNotice = normalize(fs.readFileSync(zlibFile, 'utf8')).split('\n').filter(line => line.startsWith('//')).slice(0, 18).join('\n');
assert.ok(zlibNotice.includes('This notice may not be removed'));
notices.push(`=== pako: zlib-derived source notice ===\n${zlibNotice}\n`);
for (const [name, content] of [['pdf-lib.js', wrapper], ['PDF-LIB-LICENSE.txt', license], ['THIRD-PARTY-LICENSES.txt', notices.join('\n')]]) {
  const target = path.join(root, 'extension', name);
  if (process.argv.includes('--check')) {
    assert.equal(normalize(fs.readFileSync(target, 'utf8')), content, `${name} differs from the pinned upstream package`);
  } else {
    fs.writeFileSync(target, content);
  }
}
console.log(`pdf-lib ${version}: bundled source and license verified`);
