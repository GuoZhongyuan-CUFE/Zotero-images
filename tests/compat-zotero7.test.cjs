const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const extDir = path.join(__dirname, '../extension');
const core = require(path.join(extDir, 'core.js'));

(async () => {
  // 1. Manifest version range covers Zotero 7 - 10
  const manifest = JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8'));
  assert.equal(manifest.applications.zotero.strict_min_version, '7.0');
  assert.equal(manifest.applications.zotero.strict_max_version, '10.*');

  // 2. bootstrap.js resolveTimers supports Timer.jsm fallback (Zotero 7 cold startup)
  const bootCtx = {
    ChromeUtils: {
      importESModule() { throw new Error('no sys.mjs'); },
      import(uri) {
        assert.equal(uri, 'resource://gre/modules/Timer.jsm');
        return { setInterval: () => 42, clearInterval: () => {} };
      },
    },
  };
  vm.createContext(bootCtx);
  vm.runInContext(fs.readFileSync(path.join(extDir, 'bootstrap.js'), 'utf8'), bootCtx);
  const timers = bootCtx.resolveTimers(null);
  assert.equal(timers.setInterval(), 42);
  assert.equal(typeof timers.clearInterval, 'function');

  // 3. images.js picker() & comment-images.js pickImagePaths() fall back from browsingContext to win
  const modeOpen = 0;
  const modeOpenMultiple = 3;
  const returnOK = 0;
  const fakeWin = { browsingContext: { id: 'bc-1' } };

  function makePickerCtx({ rejectBrowsingContext }) {
    const initParents = [];
    return {
      initParents,
      Components: {
        interfaces: {
          nsIFilePicker: { modeOpen, modeSave: 1, modeOpenMultiple, returnOK, returnCancel: 1 },
          nsIFile: {},
        },
        classes: {
          '@mozilla.org/filepicker;1': {
            createInstance() {
              return {
                init(parent) {
                  if (rejectBrowsingContext && parent === fakeWin.browsingContext) {
                    throw new TypeError('Gecko 115 requires nsIDOMWindow');
                  }
                  initParents.push(parent);
                },
                appendFilter() {},
                open(resolve) { resolve(returnOK); },
                file: { path: '/tmp/picked.png' },
                files: null,
              };
            },
          },
        },
      },
    };
  }

  // 3a. images.js on Gecko 115 (rejects browsingContext -> uses win)
  const img115 = makePickerCtx({ rejectBrowsingContext: true });
  const imgCtx = {
    Zotero: {
      getMainWindow: () => fakeWin,
      File: { pathToFile: p => ({ normalizedPath: p }) },
      Utilities: {
        Internal: {
          md5(fileObj, isAsync) {
            assert.equal(fileObj.normalizedPath, '/tmp/sample.pdf');
            assert.equal(isAsync, true);
            return Promise.resolve('0'.repeat(32));
          },
        },
      },
      logError: e => { throw e; },
    },
    Services: {},
    Components: img115.Components,
    IOUtils: {},
    PathUtils: { join: path.posix.join, filename: path.posix.basename },
    globalThis: null,
  };
  imgCtx.globalThis = imgCtx;
  vm.createContext(imgCtx);
  vm.runInContext(fs.readFileSync(path.join(extDir, 'images.js'), 'utf8'), imgCtx);
  const plugin = new imgCtx.PageImages({ id: 'compat-test', core });

  const picked115 = await plugin.picker('Pick', false, '*.png');
  assert.equal(picked115, '/tmp/picked.png');
  assert.equal(img115.initParents.length, 1);
  assert.equal(img115.initParents[0], fakeWin);

  // 3b. md5File() falls back to Utilities.Internal.md5 when md5Async is missing
  assert.equal(await plugin.md5File('/tmp/sample.pdf'), '0'.repeat(32));

  // 3c. images.js on Gecko 128+/140 uses browsingContext directly
  const img140 = makePickerCtx({ rejectBrowsingContext: false });
  imgCtx.Components = img140.Components;
  const picked140 = await plugin.picker('Pick', false, '*.png');
  assert.equal(picked140, '/tmp/picked.png');
  assert.equal(img140.initParents[0], fakeWin.browsingContext);

  // 4. comment-images.js pickImagePaths() falls back from browsingContext to win
  const cmt115 = makePickerCtx({ rejectBrowsingContext: true });
  const cmtCtx = {
    Zotero: { getMainWindow: () => fakeWin, Reader: { _readers: [] }, logError: e => { throw e; } },
    Components: cmt115.Components,
    IOUtils: {},
    PathUtils: { join: path.posix.join },
  };
  vm.createContext(cmtCtx);
  vm.runInContext(fs.readFileSync(path.join(extDir, 'comment-images.js'), 'utf8'), cmtCtx);
  const comments = new cmtCtx.PageImagesComments({ id: 'compat-test', getWindow: () => fakeWin });
  const pickedPaths = await comments.pickImagePaths();
  assert.deepEqual(Array.from(pickedPaths), ['/tmp/picked.png']);
  assert.equal(cmt115.initParents[0], fakeWin);

  console.log('ZOTERO_7_TO_10_COMPAT_TESTS_PASSED');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
