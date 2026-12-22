const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const load = require('../helpers/load-typescript.cjs');
afterEach(() => { delete global.window; delete global.document; });
function setup() {
  const scripts = []; let calls = 0;
  global.window = { grecaptcha: { ready: callback => callback(), execute: async (key, options) => { assert.equal(options.action, 'contact'); return `fresh-${++calls}`; } } };
  global.document = { createElement: () => ({ dataset: {}, remove() {} }), head: { append: script => scripts.push(script) } };
  return { scripts, lib: load('src/lib/recaptcha.ts') };
}
test('reCAPTCHA prepares a single SDK for concurrent focus events and generates a fresh token only on submission', async () => {
  const { scripts, lib } = setup();
  const a = lib.prepareContactCaptcha('public-test-key'), b = lib.prepareContactCaptcha('public-test-key');
  assert.equal(scripts.length, 1); scripts[0].onload();
  assert.equal(await a, await b);
  assert.equal(await lib.executeContactCaptcha('public-test-key'), 'fresh-1');
  assert.equal(await lib.executeContactCaptcha('public-test-key'), 'fresh-2');
  assert.equal(scripts.length, 1);
  await assert.rejects(lib.prepareContactCaptcha('different-key'), /CONTACT_VERIFICATION_FAILED/);
});
test('reCAPTCHA failed loading can retry and missing configuration never loads an SDK', async () => {
  const { scripts, lib } = setup();
  await assert.rejects(lib.prepareContactCaptcha(''), /CONTACT_NOT_CONFIGURED/);
  assert.equal(scripts.length, 0);
  const failed = lib.prepareContactCaptcha('public-test-key'); scripts[0].onerror();
  await assert.rejects(failed, /CONTACT_VERIFICATION_FAILED/);
  const retry = lib.prepareContactCaptcha('public-test-key'); assert.equal(scripts.length, 2); scripts[1].onload();
  assert.ok(await retry);
});
