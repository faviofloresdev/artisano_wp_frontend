const { test } = require('node:test');
const assert = require('node:assert/strict');
const puppeteer = require('puppeteer-core');
const fs = require('node:fs/promises');
const path = require('node:path');

test('Home products reveal in order, keep the 4+3 layout and reinitialize after category changes without scrolling', async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
  try {
    const page = await browser.newPage(); await page.setViewport({ width: 1440, height: 1000 });
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
    await page.goto('http://127.0.0.1:3000/es', { waitUntil: 'networkidle0' });
    if (await page.$('[data-cookie-reject]')) await page.click('[data-cookie-reject]');
    await page.waitForSelector('.home-product-grid [data-card-reveal=true]');
    assert.equal(await page.$$eval('.home-product-grid article', nodes => nodes.length), 7);
    assert.equal(await page.$eval('#products > .site-container', e => e.hasAttribute('data-reveal')), false, 'Parent does not mask individual animations');
    await page.$eval('.home-product-grid', e => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 160, behavior: 'instant' }));
    await page.waitForFunction(() => { const cards = document.querySelectorAll('.home-product-grid article'); return Number(getComputedStyle(cards[0]).opacity) > .1 && Number(getComputedStyle(cards[3]).opacity) < .1; });
    const delays = await page.$$eval('.home-product-grid article', cards => cards.slice(0, 4).map(e => parseFloat(getComputedStyle(e).transitionDelay)));
    assert.ok(delays.every((delay, i) => i === 0 || delay > delays[i - 1]), 'Visible row appears progressively');
    const out = path.resolve(__dirname, '../../../../tmp/product-reveal-visible'); await fs.mkdir(out, { recursive: true });
    await page.screenshot({ path: path.join(out, 'sequence-desktop.png') });
    for (const card of await page.$$('.home-product-grid article')) {
      await card.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForFunction(e => e.dataset.cardVisible === 'true' && Number(getComputedStyle(e).opacity) > .99, {}, card);
    }
    const columns = await page.$$eval('.home-product-grid article', cards => cards.map(e => ({ left: e.offsetLeft, top: e.offsetTop })));
    assert.ok(columns.slice(0, 4).every(e => e.top === columns[0].top));
    assert.ok(columns.slice(4).every(e => e.top === columns[4].top));
    assert.ok(columns[4].left > columns[0].left, 'Last three products remain centered');
    await page.$eval('.site-footer', e => e.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.home-product-grid article')).opacity === '0');
    await page.$eval('.home-product-grid', e => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 160, behavior: 'instant' }));
    await page.waitForFunction(() => { const cards = document.querySelectorAll('.home-product-grid article'); return Number(getComputedStyle(cards[0]).opacity) > .1 && Number(getComputedStyle(cards[3]).opacity) < .1; });
    await page.$eval('.home-category-pills', e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const before = await page.evaluate(() => scrollY);
    await page.click('.home-category-pills a[href*="category=arepas"]');
    await page.waitForFunction(() => new URL(location.href).searchParams.get('category') === 'arepas' && document.querySelectorAll('.home-product-grid article').length === 3);
    await page.waitForSelector('.home-product-grid [data-card-reveal=true]');
    assert.ok(Math.abs(await page.evaluate(() => scrollY) - before) <= 2);
  } finally { await browser.close(); }
});

test('Mobile reduced motion still reveals products with an opacity fade; no-JS content stays visible', async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
  try {
    const page = await browser.newPage(); await page.setViewport({ width: 390, height: 844 });
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.goto('http://127.0.0.1:3000/en', { waitUntil: 'networkidle0' });
    if (await page.$('[data-cookie-reject]')) await page.click('[data-cookie-reject]');
    await page.waitForSelector('.home-product-grid [data-card-reveal=true]');
    await page.$eval('.home-product-grid', e => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 140, behavior: 'instant' }));
    await page.waitForFunction(() => { const s = getComputedStyle(document.querySelector('.home-product-grid article')); return Number(s.opacity) > .1 && Number(s.opacity) < .9; });
    assert.equal(await page.$eval('.home-product-grid article', e => getComputedStyle(e).transform), 'none');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.home-product-grid article')).opacity === '1');
    await page.setJavaScriptEnabled(false);
    await page.reload({ waitUntil: 'networkidle0' });
    assert.equal(await page.$$eval('.home-product-grid article', cards => cards.filter(e => getComputedStyle(e).opacity === '1').length), 7);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  } finally { await browser.close(); }
});
