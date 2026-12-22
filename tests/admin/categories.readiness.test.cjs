const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const puppeteer = require('puppeteer-core');

// Entry-point smoke only. Real identity and scoped reads are covered by access.test.cjs.
// Full category CRUD and MFA browser coverage lives in the backend management suite.
test('CAT-UI-00 admin sign-in is available and legacy category routes stay private', async () => {
  const base = process.env.ADMIN_TEST_BASE_URL || 'http://127.0.0.1:3000';
  assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(base).hostname), 'Readiness checks target local development only.');
  const executablePath = process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : '/usr/bin/chromium');
  const artifacts = process.env.ADMIN_TEST_ARTIFACT_DIR || path.resolve('../../tmp/admin_categorias_2026-12-02');
  await fs.mkdir(artifacts,{recursive:true});
  const browser = await puppeteer.launch({executablePath,headless:true});
  try {
    const page = await browser.newPage(); const errors = []; const checks = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.setViewport({width:1440,height:900});
    for(const route of ['/admin','/admin/categories','/admin/categorias','/es/admin','/en/admin']) {
      const response = await page.goto(base+route,{waitUntil:'networkidle0'});
      checks.push({route,status:response.status()});
      assert.equal(response.status(),route==='/admin'?200:404,route);
      if(route==='/admin'){await page.waitForSelector('#staff-email');assert.equal(await page.$$eval('.admin-category-list',elements=>elements.length),0);}else {assert.equal(await page.$$eval('#staff-password,.management-form,.workspace-home',elements=>elements.length),0);}
      if(route==='/admin') await page.screenshot({path:path.join(artifacts,'admin-acceso-disponible.png'),fullPage:true});
    }
    assert.deepEqual(errors,[]);
    await fs.writeFile(path.join(artifacts,'rutas-admin.json'),JSON.stringify({scope:'Category admin readiness, not role authorization',checks},null,2));
  } finally { await browser.close(); }
});
