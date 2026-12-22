const { test } = require('node:test');
const assert = require('node:assert/strict');
const puppeteer = require('puppeteer-core');

for (const [locale, width] of [['es', 1440], ['en', 390]]) {
  test(`FILTER-SCROLL: ${locale} search, attributes, categories and reset preserve viewport`, async () => {
    const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
    try {
      const page = await browser.newPage();
      await page.setViewport({ width, height: 900 });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(`http://127.0.0.1:3000/${locale}/${locale === 'es' ? 'tienda' : 'shop'}`, { waitUntil: 'networkidle0' });
      if (await page.$('[data-cookie-reject]')) await page.click('[data-cookie-reject]');
      await page.evaluate(() => { window.__scrollTestDocument = 'retained'; });

      async function act(selector, done) {
        await page.$eval(selector, element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await new Promise(resolve => setTimeout(resolve, 250));
        const before = await page.evaluate(() => scrollY);
        assert.ok(before > 50, `test must start scrolled: ${selector}`);
        await page.click(selector);
        await page.waitForFunction(done);
        await new Promise(resolve => setTimeout(resolve, 450));
        const after = await page.evaluate(() => ({ y: scrollY, retained: window.__scrollTestDocument }));
        assert.equal(after.retained, 'retained', 'filter should not reload the document');
        assert.ok(Math.abs(after.y - before) <= 2, `${selector} moved viewport from ${before} to ${after.y}`);
      }

      await page.click('aside input[value="gluten-free"]');
      await act('aside button[type="submit"]', () => new URL(location.href).searchParams.getAll('features').includes('gluten-free') && document.querySelectorAll('.product-card').length === 7);
      await act('.category-pills a[href*="category=arepas"]', () => new URL(location.href).searchParams.get('category') === 'arepas' && document.querySelectorAll('.product-card').length === 3);
      await page.$eval('#q', element => { element.value = 'zzzz-no-product'; });
      await act('form[role="search"] button', () => new URL(location.href).searchParams.get('q') === 'zzzz-no-product' && !!document.querySelector('.empty-state'));
      assert.equal(new URL(page.url()).searchParams.get('category'), 'arepas');
      assert.ok(new URL(page.url()).searchParams.getAll('features').includes('gluten-free'));
      await act('form[role="search"] a', () => !location.search && document.querySelectorAll('.product-card').length === 7);
      assert.deepEqual(errors, []);

      // Native GET remains usable before hydration / with JavaScript disabled.
      await page.setJavaScriptEnabled(false);
      await page.reload({ waitUntil: 'networkidle0' });
      await page.$eval('#q', element => { element.value = 'zzzz-no-product'; });
      await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click('form[role="search"] button')]);
      assert.equal(new URL(page.url()).searchParams.get('q'), 'zzzz-no-product');
      assert.equal(await page.$$('.product-card').then(items => items.length), 0);
    } finally { await browser.close(); }
  });
}
