const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const puppeteer = require('puppeteer-core');

test('Footer legal links align with cookie settings and settings still open without navigating', async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
  try {
    const page = await browser.newPage();
    for (const locale of ['es', 'en']) for (const width of [320, 390, 768, 1440]) {
      await page.setViewport({ width, height: 1000 });
      await page.goto(`http://127.0.0.1:3000/${locale}`, { waitUntil: 'networkidle0' });
      if (await page.$('[data-cookie-reject]')) await page.click('[data-cookie-reject]');
      await page.$eval('.footer-bottom', e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const boxes = await page.$$eval('.footer-bottom > div > *', nodes => nodes.map(e => {
        const box = e.getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(e);
        return { top: box.top, height: box.height, textTop: range.getBoundingClientRect().top };
      }));
      assert.equal(boxes.length, 3);
      assert.ok(boxes.every(box => box.height >= 44));
      if (width >= 768) assert.ok(boxes.every(box => Math.abs(box.textTop - boxes[0].textTop) <= 1), 'Legal link text shares the same alignment');
      if (width === 1440) {
        const centers = await page.$$eval('.footer-bottom > *', nodes => nodes.map(e => { const box = e.getBoundingClientRect(); return box.top + box.height / 2; }));
        assert.ok(centers.every(center => Math.abs(center - centers[0]) <= 1), 'Copyright, legal links and closing text align vertically');
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (locale === 'es' && width === 1440) {
        const out = path.resolve(__dirname, '../../../../tmp/contact-refined'); await fs.mkdir(out, { recursive: true });
        await (await page.$('.footer-bottom')).screenshot({ path: path.join(out, 'footer-links.png') });
      }
      const url = page.url();
      await page.click('.footer-bottom button');
      await page.waitForSelector('dialog[open]');
      assert.equal(page.url(), url);
      await page.keyboard.press('Escape');
    }
  } finally { await browser.close(); }
});
