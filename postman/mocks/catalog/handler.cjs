// Local test stand-in derived from backend/docs/api/catalog.openapi.json.
// These are fixtures, never production catalog records. No purchases or deliveries.
const http = require('node:http');
// Fault mode is process-wide so the test driver and Docker caller share it.
// Catalog fixtures are immutable; no user/customer records are persisted here.
let behavior = 'normal';
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const send = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
  const error = (status, code) => send(status, { data: null, error: { status, name: status === 400 ? 'ValidationError' : 'NotFoundError', message: 'Catalog test response', details: { code } } });
  if (req.method === 'POST' && url.pathname === '/__test/mode') {
    const mode = req.body?.mode;
    if (!['normal', 'empty', 'unavailable', 'slow'].includes(mode)) return send(400, { code: 'INVALID_TEST_MODE' });
    pm.state.set('catalog.mode', mode);
    behavior = mode;
    return send(200, { mode });
  }
  const match = url.pathname.match(/^\/api\/v1\/catalog\/(products|categories)(?:\/([a-z0-9-]+))?$/);
  if (req.method !== 'GET' || !match) return send(501, { code: 'TEST_ENDPOINT_NOT_MODELED' });
  const mode = behavior;
  if (mode === 'unavailable') return send(503, { code: 'SIMULATED_UNAVAILABLE' });
  if (mode === 'slow') await new Promise(resolve => setTimeout(resolve, 6500));
  const locale = url.searchParams.get('locale');
  if (!['es', 'en'].includes(locale)) return error(400, 'INVALID_CATALOG_QUERY');
  const resource = match[1], slug = match[2];
  const allowed = slug ? ['locale'] : ['locale','q','page','pageSize', ...(resource === 'products' ? ['category'] : [])];
  if ([...url.searchParams.keys()].some(key => !allowed.includes(key) || url.searchParams.getAll(key).length !== 1)) return error(400, 'INVALID_CATALOG_QUERY');
  const page = url.searchParams.get('page') || '1', size = url.searchParams.get('pageSize') || '20';
  if (!/^[1-9][0-9]*$/.test(page) || Number(page)>10000 || !/^[1-9][0-9]*$/.test(size) || Number(size)>50) return error(400, 'INVALID_CATALOG_QUERY');
  const entry = (i) => ({ id: `00000000-0000-4000-8000-${String(i).padStart(12,'0')}`, locale,
    name: locale === 'es' ? `Producto de prueba ${String(i).padStart(2,'0')}` : `Test product ${String(i).padStart(2,'0')}`,
    slug: locale === 'es' ? `producto-prueba-${i}` : `test-product-${i}`,
    summary: i === 1 ? '<script>window.__catalogInjected=true</script>' : (locale === 'es' ? 'Presentación de prueba para verificar el catálogo.' : 'A fixture for testing the catalog.'),
    seo: { title: locale === 'es' ? `Ficha de prueba ${i}` : `Test detail ${i}`, description: 'Catalog fixture', indexable: i !== 1 } });
  const category = (i, code) => ({ id: `10000000-0000-4000-8000-${String(i).padStart(12,'0')}`, locale, name: code === 'arepas' ? 'Arepas' : 'Empanadas', slug: code, summary: null, seo: { title: null, description: null, indexable: true } });
  let rows = mode === 'empty' ? [] : resource === 'products' ? Array.from({length:13}, (_,i) => entry(i+1)) : [category(1,'arepas'), category(2,'empanadas')];
  if (slug) { const row = rows.find(item => item.slug === slug); return row ? send(200, { data: row }) : error(404,'CATALOG_NOT_FOUND'); }
  const categoryFilter = url.searchParams.get('category');
  if (categoryFilter) rows = ['arepas','empanadas'].includes(categoryFilter) ? rows.filter(item => Number(item.id.slice(-12)) % 2 === (categoryFilter === 'arepas' ? 1 : 0)) : [];
  const q = url.searchParams.get('q');
  if (q !== null && (!q.trim() || q.trim().length>80 || /[\u0000-\u001f\u007f]/.test(q))) return error(400,'INVALID_CATALOG_QUERY');
  if (q) rows = rows.filter(item => `${item.name} ${item.summary || ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  send(200, { data: rows.slice((Number(page)-1)*Number(size), Number(page)*Number(size)), meta: { pagination: { page: Number(page), pageSize: Number(size), pageCount: Math.ceil(rows.length/Number(size)), total: rows.length } } });
});
server.listen(process.env.PORT || 4311);
