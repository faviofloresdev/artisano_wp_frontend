const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const puppeteer = require('puppeteer-core');

// Diagnostic paths are proposed probes, not approved API contracts.
// This baseline records missing implementation; it never approves business workflows.
const modules = {
  products: {label:'Productos',ui:['products','productos'],api:['products'],models:['product','product-content','product-variant']},
  orders: {label:'Pedidos y ventas',ui:['orders','pedidos','sales'],api:['orders','sales'],models:['order','sale']},
  shipping: {label:'Envíos',ui:['shipping','envios'],api:['shipments'],models:['shipment']},
  stores: {label:'Locales donde comprar',ui:['stores','locales'],api:['stores'],models:['store']},
  taxes: {label:'Impuestos propios',ui:['taxes','impuestos'],api:['tax-rules'],models:['tax-rule']},
  newsletter: {label:'Suscripciones / newsletter',ui:['subscriptions','newsletter','suscripciones'],api:['newsletter-subscribers','newsletter-campaigns'],models:['newsletter-subscriber','newsletter-campaign']},
  customers: {label:'Clientes',ui:['customers','clientes'],api:['customers'],models:['customer']},
  finances: {label:'Ingresos y gastos',ui:['finances','incomes','expenses','ingresos','gastos'],api:['incomes','expenses'],models:['income','expense']},
};
const key = process.env.ADMIN_MODULE;
if(!Object.hasOwn(modules,key || '')) throw new Error('Set ADMIN_MODULE to one module: '+Object.keys(modules).join(', '));
const item = modules[key];
const base = process.env.ADMIN_TEST_BASE_URL || 'http://127.0.0.1:3000';
const api = process.env.ADMIN_TEST_API_URL || 'http://127.0.0.1:1337';
for(const url of [base,api]) assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname),'Local development only.');
const artifactDir = process.env.ADMIN_TEST_ARTIFACT_DIR || path.resolve('../../tmp/admin_resto_2026-12-02');

test(`${item.label}: admin readiness records missing screens and CRUD; no workflow acceptance`, async () => {
  await fs.mkdir(artifactDir,{recursive:true});
  const evidence = {module:key,label:item.label,businessAcceptance:'BLOCKED_NOT_IMPLEMENTED',ui:[],api:[],sourceModels:[],limits:'404 is not RBAC. No positive private flows, MFA, stock, payment, label, tax, email or financial writes are tested.'};
  const executablePath = process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : '/usr/bin/chromium');
  const browser = await puppeteer.launch({executablePath,headless:true});
  try {
    const page = await browser.newPage(); const errors=[];
    page.on('pageerror',e=>errors.push(e.message)); await page.setViewport({width:1440,height:900});
    for(const slug of item.ui) {
      const route='/admin/'+slug;
      const response=await page.goto(base+route,{waitUntil:'networkidle0',timeout:20000});
      evidence.ui.push({route,status:response.status()});
      assert.equal(response.status(),404,`${route}: admin behavior has changed; replace the absence baseline with real role/action tests.`);
      assert.equal(await page.$$eval('form',forms=>forms.length),0);
      if(slug===item.ui[0]) await page.screenshot({path:path.join(artifactDir,key+'-admin-ausente.png'),fullPage:true});
    }
    assert.deepEqual(errors,[]);
    for(const slug of item.api) {
      const route='/api/'+slug;
      const response=await fetch(api+route,{signal:AbortSignal.timeout(10000),redirect:'manual'});
      evidence.api.push({route,status:response.status});
      assert.equal(response.status,404,`${route}: inspect newly available API before updating this baseline.`);
    }
    for(const name of item.models) {
      const schema=path.resolve('../artisanobites_wp_backend/src/api',name,'content-types',name,'schema.json');
      const exists=await fs.access(schema).then(()=>true,()=>false);
      evidence.sourceModels.push({name,exists});
    }
  } finally {
    await browser.close();
    await fs.writeFile(path.join(artifactDir,key+'-readiness.json'),JSON.stringify(evidence,null,2));
  }
});
