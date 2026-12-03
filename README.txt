ARTISANO FRONTEND | MAPA PUBLICO ES/EN
2 de diciembre de 2026

Next.js 16.5.0, React 19.3.1, Tailwind 4.3.5 y base compatible con shadcn/ui.
El nombre artisanobites_wp_frontend se conserva; no es WordPress.
Fuente: ../Mapa de sitio/ARTISANO - Mapa de sitio y contenido.txt, revisión local v0.6.

IMPLEMENTADO
- / selector ES/EN; /es y /en inicio con familias, destacados publicados, ingredientes, marca y puntos de venta.
- Menú Inicio, Tienda, Dónde comprar, Nosotros, Contacto; idioma, carrito y menú móvil con Escape/foco.
- /es/tienda y /en/shop: categorías publicadas, búsqueda literal, paginación, vacío, error y recuperación.
- Ficha /es/tienda/[slug] y /en/shop/[slug]: lectura editorial; alérgenos/preparación pendientes de datos. Cambio de idioma en ficha vuelve a tienda traducida, sin asumir equivalencia de slugs.
- Estructura de páginas: nosotros/about, ingredientes/ingredients, compra-local/where-to-buy, contacto/contact, preguntas-frecuentes/faq, envios-y-devoluciones/shipping-and-returns, privacidad/privacy, terminos-y-condiciones/terms, carrito/cart, checkout y pedido/order. Todas bajo /es o /en.
- Contacto: hero con enlace FAQ > formulario > información. Validaciones, consentimiento, foco de errores, bloqueo de doble clic, timeout y conservación de datos ante fallo.
- /api/contact preparatorio deniega orígenes ajenos y responde 503 sin integración. No entrega, almacena ni registra mensajes; Resend/reCAPTCHA pendientes.
- Carrito vacío y checkout bloqueado; paid=true en URL nunca confirma un pago. No hay operación de compra aún.
- SSR, idioma HTML, metadatos/canonical con SITE_URL, alternates de páginas conocidas, robots y sitemap inicial de inicio/tienda/FAQ. Búsquedas, filtros, páginas incompletas y estados comerciales con noindex. Sitemap de productos pendiente de publicación completa.
- Logo original del manual, tokens visuales, componentes por tarea y empaques originales existentes en coming-soon/assets. Sin fotografías/reseñas/redes/direcciones/claims alimentarios inventados.
- /[locale]/products/[slug] redirige 308 a ficha localizada.

ARRANQUE LOCAL
Requiere Docker y backend configurado según su README. Node 24. No imprimir ni versionar .env.
Desde backend:
docker compose up -d database
docker compose run --rm backend npm ci --no-audit --no-fund
docker compose run --rm backend npm run compile
docker compose run --rm --service-ports --use-aliases backend npm run start
Desde esta carpeta:
docker compose run --rm frontend npm ci --no-audit --no-fund
docker compose run --rm frontend npm run build
docker compose run --rm --service-ports frontend npm run start
Abrir http://127.0.0.1:3000 (evitar localhost si otro servicio ocupa IPv6).
Para editar: docker compose up frontend usa next dev.
Red artisano-backend_default requerida. Puertos loopback; PostgreSQL sin puerto público.
Detener frontend antes de compilar: build y servidor comparten .next. No eliminar volúmenes para actualizar.
STRAPI_URL solo en servidor sin token privado; timeout de catálogo 5 segundos, sin caché.
SITE_URL debe coincidir con el origen público para canonical/contacto. HTTPS en producción; loopback HTTP permitido localmente.

PRUEBAS
Build valida TypeScript. Preparación/comandos: tests/README.txt.
npm run test:e2e
21 pruebas de navegador aprobadas en simulación HTTP local: ES/EN, categorías, búsqueda, paginación, ficha, escape HTML, formulario, teclado/móvil, errores, timeout, recuperación, 404 y SEO.
Simulador y fixtures en postman/; nunca se cargan al backend normal. Chrome/Chromium por CHROME_PATH y Puppeteer Core bloqueado como dependencia de desarrollo.
22 pruebas backend reales por separado; el mock no acredita restricciones SQL ni autorización privada.
Capturas/reportes auxiliares: ../../tmp/frontend_mapa_2026-12-02.

PENDIENTES
Base pública revisable, no tienda lista para producción ni diseño final aprobado.
Faltan fotografía, contenido confirmado, textos legales, direcciones/coordenadas, datos comerciales y fuentes autorizadas. Páginas incompletas muestran estado y noindex.
API actual solo id/locale/name/slug/summary/seo: precios, inventario, variantes, facetas, carrito/checkout real, Stripe, impuestos, envíos, newsletter, Resend/reCAPTCHA/Maps, /admin/permisos/MFA y finanzas pendientes.
Mapa sin activar hasta definir función, direcciones y configuración; transportista UPS/USPS pendiente.
Compra recurrente retirada por revisión posterior del mapa local. Newsletter separado conserva fase pendiente.
Backend aún requiere flujo editorial autorizado para publicar; no importar datos comerciales mediante SQL.
No se modificaron AWS, GoDaddy ni DNS. Compose es local, no despliegue de producción.
Contrato: ../artisanobites_wp_backend/docs/api/catalog.openapi.json.

ACTUALIZACIÓN VISUAL HALLMARK
Paleta saturada del manual, paquetes originales en hero/familias y cinco separadores entre secciones (SectionDivider). Colores/fuentes centralizados en src/app/tokens.css; accesibilidad en base.css. Fuente provisional Trebuchet MS/Arial, sin fuentes propietarias recibidas. No se infieren claims universales desde empaques. La API sigue pendiente de fotografías vinculadas a cada producto publicado.
Hallmark: 0 FAIL y 0 REFLEX en auditoría de fuentes/render de portada; 34/34 enlaces, 4/4 campos y 4/4 handlers conservados. F21 cubre nuevos separadores, medios y foco; suite 21/21. Capturas/comparación en ../../tmp/.hallmark/ y reporte en ../../tmp/hallmark_frontend_2026-12-02.
Next agentRules y recordatorios agentUpgrade desactivados para respetar la ubicación tmp/ de archivos de IA; no se cambian dependencias ni se realizan upgrades automáticos.


ADMIN PARCIAL — 3 DICIEMBRE 2026
/admin?lang=es y /admin?lang=en: acceso correo/contraseña, inscripción TOTP, respaldo y consulta de categorías según alcance explícito. BFF /api/staff con allowlist, cookies y comprobación de origen. SITE_URL debe corresponder al origen público; STRAPI_URL solo en servidor. No hay registro público ni cuentas reales provisionadas. Invitaciones/recuperación y CRUD pendientes. Esta actualización sustituye la ausencia total del admin descrita anteriormente.
Build de producción aprobado; siete flujos de navegador contra backend real aislado y21regresiones públicas aprobados. Ver tests/README.txt y backend/tests/STAFF-ACCESS.txt. Vista local http://127.0.0.1:3000/admin; no requiere acceso al admin técnico de Strapi.


HOME: FILTRO DE CATEGOR?AS ? 3 DICIEMBRE 2026
Botones compactos de categor?as publicadas y Todos sobre los productos. Navegaci?n GET en el home (?category=slug#products), hasta cuatro fichas, dise?o4/2/1columnas, selecci?n visible y teclado. F22/F23 cubren ES/EN, selecci?n/reset/recarga/m?vil y vac?o/fallo/entrada inv?lida sobre simulaci?n HTTP existente; no cambi? el contrato backend.


ACTUALIZACI?N HOME ? SIETE PRODUCTOS
La secci?n del home muestra hasta siete productos por categor?a (o Todos). En escritorio son dos filas de4y3, con segunda fila centrada cuando hay siete; tablet2columnas y m?vil1columna. Los botones siguen siendo compactos y los datos provienen solo del cat?logo publicado. Sustituye el l?mite previo de cuatro del home; no modifica tienda ni API.


CORRECCIÓN: SECCIÓN QUÉ SE TE ANTOJA HOY
Se reemplazan sus tarjetas grandes por los filtros compactos y el listado de siete productos. Se retira el segundo bloque de productos. F22 comprueba la sección exacta, ausencia de .family-card/.family-grid y bloque único; F21 conserva cuatro separadores decorativos. Evidencia tmp/home_antojo_2026-12-03.
