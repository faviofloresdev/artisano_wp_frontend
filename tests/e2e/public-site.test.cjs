const { before, after, beforeEach, afterEach, test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const puppeteer = require('puppeteer-core');

const base = process.env.E2E_BASE_URL || 'http://127.0.0.1:3001';
const simulation = process.env.E2E_SIMULATION_URL || 'http://127.0.0.1:4312/catalog';
const artifactDir = process.env.E2E_ARTIFACT_DIR || path.resolve('../../tmp/frontend_mapa_2026-12-02');
let browser, page, runtimeErrors, externalRequests;
const mode = async (value) => {
  const response = await fetch(`${simulation}/__test/mode`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: value }) });
  assert.equal(response.status, 200, 'Postman simulation must be running; no real backend is mutated.');
};
const go = (route) => page.goto(base + route, { waitUntil: 'networkidle0', timeout: 20000 });
const text = (selector = 'main') => page.$eval(selector, el => el.textContent);
const clickNavigate = (selector) => Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click(selector)]);
before(async () => {
  await fs.mkdir(artifactDir, { recursive: true });
  const executablePath = process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : '/usr/bin/chromium');
  browser = await puppeteer.launch({ executablePath, headless: true });
});
after(async () => { await mode('normal'); if (browser) await browser.close(); });
beforeEach(async () => {
  await mode('normal'); page = await browser.newPage();
  runtimeErrors = []; externalRequests = [];
  page.on('pageerror', error => runtimeErrors.push(error.message));
  page.on('request', request => { if (!request.url().startsWith(base) && !request.url().startsWith('data:')) externalRequests.push(request.url()); });
  await page.setViewport({ width: 1440, height: 1000 });
});
afterEach(async () => { if (page) await page.close(); assert.deepEqual(runtimeErrors, []); assert.deepEqual(externalRequests, []); });

test('F01 root opens home directly and all public sitemap sections are reachable in ES/EN', { timeout: 60000 }, async () => {
  assert.equal((await go('/')).status(), 200);
  assert.equal(new URL(page.url()).pathname, '/es');
  assert.equal(await page.$eval('html', el => el.lang), 'es');
  const routes = { es: ['tienda','nosotros','ingredientes','compra-local','contacto','preguntas-frecuentes','envios-y-devoluciones','privacidad','terminos-y-condiciones','carrito','checkout','pedido'], en: ['shop','about','ingredients','where-to-buy','contact','faq','shipping-and-returns','privacy','terms','cart','checkout','order'] };
  for (const [locale, sections] of Object.entries(routes)) for (const section of sections) {
    assert.equal((await go(`/${locale}/${section}`)).status(), 200, `${locale}/${section}`);
    assert.equal(await page.$eval('html', el => el.lang), locale);
    assert.equal(await page.$$eval('h1', elements => elements.length), 1, `${locale}/${section} has one h1`);
  }
});

test('F02 desktop home matches the map and uses the original logo with no layout overflow', async () => {
  await go('/es');
  assert.match(await text('h1'), /arepas y empanadas colombianas en Florida/i);
  assert.equal(await page.$$eval('#main-navigation > a', elements => elements.length), 5);
  assert.equal(await page.$eval('header img', el => el.complete && el.naturalWidth > 0), true);
  assert.equal(await page.$$eval('.product-card', elements => elements.length), 7);
  assert.equal(await page.$$eval('.catalog-preview-note,.product-preview-image', elements => elements.length), 0, 'ordinary configuration never enables local demo presentation');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.ok(!(await text()).includes('suscripción'));
  await page.screenshot({ path: path.join(artifactDir, 'home-desktop.png'), fullPage: true });
});

test('F03 mobile menu opens, closes after navigation and remains within viewport', async () => {
  await page.setViewport({ width: 390, height: 844, isMobile: true });
  await go('/es');
  assert.equal(await page.$eval('.menu-toggle', el => el.getAttribute('aria-expanded')), 'false');
  assert.equal(await page.$eval('#main-navigation', el => getComputedStyle(el).display), 'none');
  await page.click('.menu-toggle');
  assert.equal(await page.$eval('.menu-toggle', el => el.getAttribute('aria-expanded')), 'true');
  await page.keyboard.press('Escape');
  assert.equal(await page.$eval('.menu-toggle', el => el.getAttribute('aria-expanded')), 'false');
  assert.equal(await page.$eval('.menu-toggle', el => document.activeElement === el), true);
  await page.click('.menu-toggle');
  await clickNavigate('#main-navigation a[href="/es/tienda"]');
  assert.equal(await page.$eval('.menu-toggle', el => el.getAttribute('aria-expanded')), 'false');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: path.join(artifactDir, 'shop-mobile.png'), fullPage: true });
  await page.screenshot({ path: path.join(artifactDir, 'shop-mobile-top.png') });
});

test('F04 published category filter and clear preserve the correct product set', async () => {
  await go('/es/tienda');
  assert.equal(await page.$$eval('.product-card', elements => elements.length), 12);
  await clickNavigate('.category-pills a[href*="category=arepas"]');
  assert.equal(await page.$$eval('.product-card', elements => elements.length), 7);
  assert.equal(await page.$eval('.category-pills a[aria-current]', el => el.textContent), 'Arepas');
  await clickNavigate('.category-pills a:first-child');
  assert.equal(await page.$$eval('.product-card', elements => elements.length), 12);
  assert.ok(!new URL(page.url()).searchParams.has('category'));
});

test('F05 pagination reaches page two without duplicating or dropping the last entry', async () => {
  await go('/es/tienda');
  await clickNavigate('.pagination a[href*="page=2"]');
  assert.equal(await page.$$eval('.product-card', elements => elements.length), 1);
  assert.match(await text('.product-card'), /Producto de prueba 13/);
  assert.match(await text('.pagination'), /Página 2 de 2/);
});

test('F06 searching, no results and clearing the query are real GET navigation flows', async () => {
  await go('/es/tienda');
  await page.type('#q', 'prueba 13');
  await clickNavigate('.search-form button');
  assert.equal(await page.$$eval('.product-card', elements => elements.length), 1);
  assert.match(await text('.product-card'), /prueba 13/);
  await go('/es/tienda?q=no-coincide');
  assert.match(await text('.empty-state'), /No encontramos productos/);
  assert.equal(await page.$eval('meta[name="robots"]', el => el.content), 'noindex, follow');
  await clickNavigate('.search-form a[href="/es/tienda"]');
  assert.equal(await page.$$eval('.product-card', elements => elements.length), 12);
});

test('F07 product detail, allergens and cooking sections render without interpreting stored HTML', async () => {
  await go('/es/tienda/producto-prueba-1');
  assert.equal(await text('h1'), 'Producto de prueba 01');
  assert.match(await text(), /Información de alérgenos/);
  assert.match(await text(), /Instrucciones de preparación/);
  assert.equal(await page.evaluate(() => window.__catalogInjected), undefined);
  assert.match(await text('.product-summary'), /<script>/);
  assert.equal(await page.$eval('meta[name="robots"]', el => el.content), 'noindex, follow');
  assert.equal(await page.$eval('link[rel="canonical"]', el => el.href), new URL('/es/tienda/producto-prueba-1', base).href);
});

test('F08 English product uses its own slug; language switch returns to the translated shop', async () => {
  await go('/en/shop/test-product-2');
  assert.equal(await page.$eval('html', el => el.lang), 'en');
  assert.equal(await text('h1'), 'Test product 02');
  assert.match(await text(), /Easy cooking instructions/);
  await clickNavigate('.header-tools a[hreflang="es"]');
  assert.equal(new URL(page.url()).pathname, '/es/tienda');
});

test('F09 contact hero links to FAQ before the form and validates without sending invalid data', async () => {
  await go('/es/contacto');
  assert.ok(await page.$('.page-hero a[href="/es/preguntas-frecuentes"]'));
  assert.equal(await page.$eval('main > section:nth-child(2)', el => el.classList.contains('contact-section')), true);
  let writes = 0; page.on('request', req => { if (req.method() === 'POST' && req.url().endsWith('/api/contact')) writes++; });
  await page.click('.contact-form button');
  await page.waitForSelector('#name-error');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'name');
  assert.equal(await page.$$eval('.field-error', elements => elements.length), 5);
  assert.equal(writes, 0);
});

test('F10 contact double submit does not duplicate requests and failure preserves entered data', async () => {
  await page.setViewport({ width: 390, height: 844, isMobile: true });
  await go('/en/contact');
  for (const [selector, value] of [['#name','Test user'],['#email','test@example.com'],['#subject','Test inquiry'],['#message','A local automated test message.']]) await page.type(selector, value);
  await page.click('input[name="consent"]');
  let writes = 0; page.on('request', req => { if (req.method() === 'POST' && req.url().endsWith('/api/contact')) writes++; });
  await page.evaluate(() => { const form = document.querySelector('.contact-form'); form.dispatchEvent(new Event('submit', { bubbles:true, cancelable:true })); form.dispatchEvent(new Event('submit', { bubbles:true, cancelable:true })); });
  await page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent.includes('could not send'));
  assert.ok(writes <= 1);
  assert.equal(await page.$eval('#email', el => el.value), 'test@example.com');
  assert.equal(await page.$eval('#message', el => el.value), 'A local automated test message.');
  assert.equal(await page.$eval('.contact-form button', el => el.disabled), false);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: path.join(artifactDir, 'contact-mobile-error.png'), fullPage: true });
});

test('F11 contact HTTP endpoint denies foreign origins and non-JSON requests', async () => {
  const denied = await fetch(base + '/api/contact', { method:'POST', headers:{ Origin:'https://foreign.example' } });
  assert.equal(denied.status, 403);
  const unavailable = await fetch(base + '/api/contact', { method:'POST', headers:{ Origin:base } });
  assert.equal(unavailable.status, 415);
  assert.deepEqual(await unavailable.json(), { code:'INVALID_CONTENT_TYPE' });
});

test('F12 FAQ can be expanded using only keyboard', async () => {
  await go('/es/preguntas-frecuentes');
  await page.focus('details summary'); await page.keyboard.press('Space');
  assert.equal(await page.$eval('details', el => el.open), true);
  assert.match(await text('details'), /Florida/);
});

test('F13 empty purchase states never treat URL parameters as a successful payment', async () => {
  await go('/es/carrito'); assert.match(await text(), /carrito está esperando/);
  await go('/es/checkout'); assert.match(await text(), /Primero elige tus productos/);
  await go('/es/pedido?paid=true&orderId=123'); assert.match(await text(), /No hay un pedido verificado/);
  assert.equal(await page.$$eval('iframe', elements => elements.length), 0);
});

test('F14 empty published catalog has a distinct state from service failure', async () => {
  await mode('empty'); await go('/es/tienda');
  assert.match(await text(), /Todavía no hay productos publicados/);
  assert.equal(await page.$$eval('.product-card', elements => elements.length), 0);
});

test('F15 service failure offers retry, and retry recovers after the dependency is restored', async () => {
  await mode('unavailable'); await go('/es/tienda');
  await page.waitForFunction(() => document.querySelector('main')?.textContent.includes('Reintentar'));
  assert.ok(!(await text()).includes('host.docker.internal'));
  await mode('normal'); await clickNavigate('main button');
  assert.equal(await page.$$eval('.product-card', elements => elements.length), 12);
});

test('F16 dependency timeout is bounded and exposes a recoverable error', async () => {
  await mode('slow'); const started = Date.now(); await go('/en/shop');
  await page.waitForFunction(() => document.querySelector('main')?.textContent.includes('Try again'));
  assert.ok(Date.now() - started < 15000);
});

test('F17 invalid locale, sections, product and query values return 404; private admin is not exposed', async () => {
  for (const route of ['/fr','/es/unknown','/en/shop/missing','/es/tienda?page=0','/es/tienda?category=invalid_slug','/es/admin']) assert.equal((await go(route)).status(),404,route);
  assert.equal((await go('/admin')).status(),200);
  assert.equal(await page.$$eval('.admin-category-list',elements=>elements.length),0);
  const legacy = await fetch(base + '/es/products/producto-prueba-1',{ redirect:'manual' });
  assert.equal(legacy.status,308); assert.equal(legacy.headers.get('location'),'/es/tienda/producto-prueba-1');
});

test('F18 home survives catalog failure without fake reviews, social posts or commercial claims', async () => {
  await mode('unavailable'); assert.equal((await go('/es')).status(),200);
  assert.match(await text('h1'),/Momentos/); assert.match(await text('.catalog-notice'),/no está disponible/);
  const content = await text(); assert.ok(!content.includes('sin gluten')); assert.ok(!content.includes('★★★★★'));
});

test('F19 public layouts remain readable without horizontal overflow at 390px', async () => {
  await page.setViewport({ width:390, height:844, isMobile:true });
  for (const route of ['/es','/en','/es/nosotros','/es/ingredientes','/es/compra-local','/es/contacto','/es/preguntas-frecuentes','/es/envios-y-devoluciones','/es/privacidad','/es/carrito','/en/shop/test-product-2']) {
    await go(route);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true,route);
  }
  await go('/es'); await page.screenshot({ path:path.join(artifactDir,'home-mobile-top.png') });
});

test('F20 robots and sitemap include public indexable routes and exclude private/purchase routes', async () => {
  const robots = await fetch(base + '/robots.txt').then(response => response.text());
  assert.match(robots,/Disallow: \/admin/); assert.match(robots,/Disallow: \/api\//);
  const sitemap = await fetch(base + '/sitemap.xml').then(response => response.text());
  assert.match(sitemap,/\/es\/tienda/); assert.match(sitemap,/\/en\/shop/);
  assert.ok(!sitemap.includes('/checkout')); assert.ok(!sitemap.includes('/admin'));
  await go('/es/privacidad'); assert.equal(await page.$eval('meta[name="robots"]', el => el.content),'noindex, follow');
});

test('F21 section separators stay decorative and the vivid hero keeps original media and visible focus', async () => {
  await go('/es');
  assert.equal(await page.$$eval('.section-divider', elements => elements.length), 4);
  assert.equal(await page.$$eval('.section-divider', elements => elements.every(el => el.getAttribute('aria-hidden') === 'true' && !el.querySelector('a,button,input'))), true);
  await page.waitForFunction(() => [...document.querySelectorAll('.hero-carousel-panel[aria-hidden="false"] .hero-art img')].length === 1 && [...document.querySelectorAll('.hero-carousel-panel[aria-hidden="false"] .hero-art img')].every(image => image.complete && image.naturalWidth > 0));
  const contrast = await page.$eval('.hero-actions a', el => {
    el.focus();
    const style = getComputedStyle(el);
    const surface = style.backgroundColor;
    const luminance = rgb => { const c = rgb.match(/[\d.]+/g).slice(0,3).map(Number).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126*c[0] + .7152*c[1] + .0722*c[2]; };
    const a = luminance(style.outlineColor), b = luminance(surface);
    return { ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05), width:parseFloat(style.outlineWidth) };
  });
  assert.ok(contrast.ratio >= 3, 'Focus remains distinguishable on saturated brand surfaces');
  assert.ok(contrast.width >= 2);
  for (const width of [1440,390]) {
    await page.setViewport({width,height:1000});
    assert.equal(await page.$eval('.featured-section',e=>getComputedStyle(e).borderTopWidth),'0px','no straight line below the hero wave');
    const expectedHeight=width===390?56:80;
    assert.equal(await page.$$eval('.section-divider',(elements,height)=>elements.every(e=>{
      const svg=e.querySelector('svg'),style=getComputedStyle(e);
      return svg&&svg.querySelector('path')&&svg.getAttribute('focusable')==='false'&&e.getBoundingClientRect().height===height&&Math.abs(svg.getBoundingClientRect().width-innerWidth)<1&&style.borderTopWidth==='0px'&&style.borderBottomWidth==='0px'&&getComputedStyle(svg.querySelector('path')).stroke==='none';
    }),expectedHeight),true,'every separator uses a full-width decorative SVG wave without border or stroke');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.$eval('#products',e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-200,behavior:'instant'}));
    await page.screenshot({path:path.join(artifactDir,`hero-boundary-${width}.png`)});
    await page.$eval('#products + .section-divider',e=>e.scrollIntoView({block:'center'}));
    await page.screenshot({path:path.join(artifactDir,`section-divider-${width}.png`)});
  }
});


test('F22 home category buttons filter in place in ES/EN and reset to all', async () => {
  for (const locale of ['es','en']) {
    await page.setViewport({width:1440,height:1000});
    await go('/'+locale);
    assert.equal(await page.$$eval('#products .product-card',e=>e.length),7);
    assert.equal(await page.$$eval('.home-category-pills a',e=>e.length),3);
    assert.equal(await page.$eval('#products h2',e=>e.textContent),locale==='es'?'¿Qué se te antoja hoy?':'What are you craving?');
    assert.equal(await page.$$eval('.family-card,.family-grid',e=>e.length),0,'large family cards were replaced');
    assert.equal(await page.$$eval('#products',e=>e.length),1,'one consolidated product section');
    const cards=await page.$$eval('#products .product-card',elements=>elements.map(e=>{const r=e.getBoundingClientRect();return {top:Math.round(r.top),left:r.left,width:r.width};}));
    const rows=Object.values(cards.reduce((groups,card)=>{groups[card.top]=(groups[card.top]||0)+1;return groups;},{}));
    assert.deepEqual(rows,[4,3]);
    assert.ok(cards[4].left>cards[0].left,'second row is centered');
    assert.ok(Math.abs(cards[4].width-cards[0].width)<1,'same card width in both rows');
    const pillsBox=await page.$eval('.home-category-pills',e=>e.getBoundingClientRect().bottom);
    const productsTop=await page.$eval('.home-product-grid',e=>e.getBoundingClientRect().top);
    assert.ok(pillsBox<productsTop);
    await clickNavigate('.home-category-pills a[href*="category=empanadas"]');
    assert.equal(new URL(page.url()).pathname,'/'+locale);
    assert.equal(new URL(page.url()).hash,'#products');
    assert.equal(await page.$eval('.home-category-pills a[aria-current]',e=>e.textContent),'Empanadas');
    const names=await page.$$eval('#products .product-card h3',e=>e.map(x=>x.textContent));
    assert.equal(names.length,6);
    assert.ok(names.every(name=>Number(name.match(/\d+/)[0])%2===0));
    await page.reload({waitUntil:'networkidle0'});
    assert.equal(await page.$eval('.home-category-pills a[aria-current]',e=>e.textContent),'Empanadas');
    assert.match(await page.$eval('meta[name=robots]',e=>e.content),/noindex/);
    await page.focus('.home-category-pills a:first-child');
    await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.keyboard.press('Enter')]);
    assert.ok(!new URL(page.url()).searchParams.has('category'));
    assert.equal(await page.$eval('.home-category-pills a[aria-current]',e=>e.textContent),locale==='es'?'Todos':'All');
    await page.setViewport({width:390,height:844});
    await go('/'+locale+'?category=arepas#products');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.ok(await page.$eval('.home-category-pills a',e=>e.getBoundingClientRect().height)>=44);
  }
  await page.screenshot({path:path.join(artifactDir,'home-products-mobile.png')});
  await page.setViewport({width:1440,height:1000});await go('/es?category=arepas#products');
  await page.screenshot({path:path.join(artifactDir,'home-products-desktop.png')});
});

test('F23 home category empty, invalid and dependency failure never show unrelated products', async () => {
  await go('/es?category=desconocida#products');
  assert.equal(await page.$$eval('#products .product-card',e=>e.length),0);
  assert.ok(await page.$('#products .catalog-notice'));
  await clickNavigate('#products .catalog-notice a');
  assert.equal(await page.$$eval('#products .product-card',e=>e.length),7);
  assert.equal((await go('/es?category=bad_value')).status(),404);
  assert.equal((await go('/es?category=arepas&category=empanadas')).status(),404);
  await mode('empty');await go('/es');
  assert.equal(await page.$$eval('.home-category-pills a',e=>e.length),1);
  assert.equal(await page.$$eval('#products .product-card',e=>e.length),0);
  await mode('unavailable');await go('/en?category=arepas#products');
  assert.equal(await page.$$eval('#products .product-card',e=>e.length),0);
  assert.ok(await page.$('#products .catalog-notice'));
  await mode('normal');await page.reload({waitUntil:'networkidle0'});
  assert.equal(await page.$$eval('#products .product-card',e=>e.length),7);
});
