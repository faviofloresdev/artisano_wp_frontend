const { test } = require('node:test');
const assert = require('node:assert/strict');
const puppeteer = require('puppeteer-core');
const executablePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sdk = 'window.grecaptcha={ready:callback=>callback(),execute:async()=>"synthetic-token-not-submitted"};';

test('Shared reCAPTCHA loads on public pages with forms, survives navigation and never sends form data on loading', async () => {
  const browser = await puppeteer.launch({ executablePath, headless: true });
  try {
    const page = await browser.newPage(); let loads = 0, writes = 0; const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setRequestInterception(true);
    page.on('request', r => {
      if (r.url().startsWith('https://www.google.com/recaptcha/api.js?')) { loads++; return r.respond({ contentType: 'application/javascript', body: sdk }); }
      if (r.method() === 'POST' && /\/api\/(contact|purchase)/.test(r.url())) writes++;
      return r.continue();
    });
    for (const [locale, route, width] of [['es','',1440],['es','tienda',1440],['es','contacto',1440],['es','checkout',1440],['en','faq',390]]) {
      await page.setViewport({ width, height: 1000 });
      await page.goto(`http://127.0.0.1:3000/${locale}${route ? '/'+route : ''}`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('[data-recaptcha-presence=ready]');
      assert.equal(await page.$$eval('[data-artisano-captcha]', nodes => nodes.length), 1);
      await page.focus('#newsletter-email');
      assert.equal(await page.$$eval('[data-artisano-captcha]', nodes => nodes.length), 1);
    }
    if (await page.$('[data-cookie-reject]')) await page.click('[data-cookie-reject]');
    const before = loads;
    await page.$eval('.footer-discover a', e => e.click());
    await page.waitForFunction(() => location.pathname === '/en/shop');
    await page.waitForSelector('[data-recaptcha-presence=ready]');
    assert.equal(loads, before, 'Client navigation reuses the loaded SDK');
    assert.equal(writes, 0); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('A blocked shared SDK retries on field focus without blocking data entry', async () => {
  const browser = await puppeteer.launch({ executablePath, headless: true });
  try {
    const page = await browser.newPage(); let attempts = 0;
    await page.setRequestInterception(true);
    page.on('request', r => {
      if (r.url().startsWith('https://www.google.com/recaptcha/api.js?')) return ++attempts === 1 ? r.abort('failed') : r.respond({ contentType: 'application/javascript', body: sdk });
      return r.continue();
    });
    await page.goto('http://127.0.0.1:3000/es', { waitUntil: 'networkidle0' });
    await page.waitForSelector('[data-recaptcha-presence=unavailable]');
    await page.focus('#newsletter-email');
    await page.waitForSelector('[data-recaptcha-presence=ready]');
    assert.equal(attempts, 2);
    await page.type('#newsletter-email', 'visitor@example.invalid');
    assert.equal(await page.$eval('#newsletter-email', e => e.value), 'visitor@example.invalid');
    assert.equal(await page.$$eval('[data-artisano-captcha]', nodes => nodes.length), 1);
  } finally { await browser.close(); }
});
