ARTISANO FRONTEND | MAPA PUBLICO ES/EN
2 de diciembre de 2026

Next.js 16.5.0, React 19.3.1, Tailwind 4.3.5 y base compatible con shadcn/ui.
El nombre artisanobites_wp_frontend se conserva; no es WordPress.
Fuente: ../Mapa de sitio/ARTISANO - Mapa de sitio y contenido.txt, revisión local v0.6.

ARRANQUE LOCAL DESDE TERMINAL
npm run dev desde esta carpeta; Strapi debe estar activo en18338.
Next permite 127.0.0.1 y localhost en allowedDevOrigins. Mantenerlos para que HMR y la hidratacion del navegador funcionen al iniciar con hostname0.0.0.0.
.env.local requiere STRAPI_URL=http://127.0.0.1:18338, CMS_URL=http://127.0.0.1:18338 y SITE_URL=http://127.0.0.1:3000.
LOCAL_CATALOG_URL vacio consume el catalogo real de Strapi. PURCHASE_TEST_MODE=true conserva el flujo de prueba local.
Usar http://127.0.0.1:3000 para que el origen del panel coincida con la autenticacion del backend.
Estas variables se mantienen en .env.local junto a las claves existentes; el lanzador nativo ya no es necesario para suministrar las URLs.

IMPLEMENTADO
- / selector ES/EN; /es y /en inicio con familias, destacados publicados, ingredientes, marca y puntos de venta.
- Menú Inicio, Tienda, Dónde comprar, Nosotros, Contacto; idioma, carrito y menú móvil con Escape/foco.
- /es/tienda y /en/shop: categorías publicadas, búsqueda literal, paginación, vacío, error y recuperación.
- Ficha /es/tienda/[slug] y /en/shop/[slug]: lectura editorial; alérgenos/preparación pendientes de datos. Cambio de idioma en ficha vuelve a tienda traducida, sin asumir equivalencia de slugs.
- Estructura de páginas: nosotros/about, ingredientes/ingredients, compra-local/where-to-buy, contacto/contact, preguntas-frecuentes/faq, envios-y-devoluciones/shipping-and-returns, privacidad/privacy, terminos-y-condiciones/terms, carrito/cart, checkout y pedido/order. Todas bajo /es o /en.
- Contacto: hero con enlace FAQ > formulario > información. Validaciones, consentimiento, foco de errores, bloqueo de doble clic, timeout y conservación de datos ante fallo.
- /api/contact preparatorio deniega orígenes ajenos y responde 503 sin integración. No entrega, almacena ni registra mensajes; Resend/reCAPTCHA pendientes.
- Carrito vacío y checkout bloqueado; paid=true en URL nunca confirma un pago. No hay operación de compra aún.
- SSR, idioma HTML, metadatos/canonical con SITE_URL, alternates de páginas conocidas, robots y sitemap de páginas listas y productos publicados con indexable=true. Búsquedas, filtros, páginas incompletas y estados comerciales con noindex. El sitemap de productos depende de la disponibilidad del catálogo y no incluye datos de la vista previa local.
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


VISTA LOCAL CON PRODUCTOS DE DEMOSTRACIÓN — 4 DICIEMBRE2026
Objetivo: revisar el home completo antes de disponer de un catálogo aprobado. No se cargan fixtures en Strapi, ni se cambia Vercel. Los nombres Demo y las fotografías son ejemplos para revisar diseño, no SKUs ni información comercial confirmada.

Preparación desde este directorio, con Docker y dependencias instaladas:
1. Mantener el backend local activo (red artisano-backend_default).
2. Detener únicamente el frontend local antes de compilar:
   docker stop artisano-frontend-local
   docker compose run --rm frontend npm run build
3. En otra terminal mantener abierta la simulación HTTP existente:
   postman simulation run postman/simulations/frontend.sim.yaml --port 4312
4. Activar el perfil de vista visual en PowerShell:
   Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:4312/catalog/__test/mode' -ContentType 'application/json' -Body '{"mode":"preview"}'
5. Iniciar frontend con override optativo, manteniendo Strapi real para staff:
   docker compose -f compose.yaml -f compose.preview.yaml run --rm --service-ports --name artisano-frontend-local frontend npm run start
6. Abrir http://127.0.0.1:3000/es#products o http://127.0.0.1:3000/en#products.

Pruebas con esa configuración activa: npm run test:preview (Node24, Chrome y Puppeteer). Cuatro flujos navegador y una guardia de configuración aprobados. El catálogo vuelve al modo preview al terminar esas pruebas. La suite pública normal se ejecuta por separado y puede cambiar el modo global de la simulación; no correrlas a la vez.
Para volver al catálogo Strapi real: detener frontend-local y la simulación; iniciar el frontend sin compose.preview.yaml. La base real seguirá vacía hasta cargar y publicar productos aprobados.
LOCAL_CATALOG_URL solo se acepta cuando SITE_URL es loopback; dejarla vacía en Vercel. No cambiar el origen público por localhost para habilitar la demostración en producción. Auxiliares/capturas: tmp/preview_local_2026-12-04.


HERO CON CARRUSEL — 4 DICIEMBRE2026
Tres imágenes originales, navegación manual circular con flechas laterales, tres indicadores, teclado y accesibilidad ES/EN. npm run test:hero ejecuta3casos de navegador contra127.0.0.1:3000 (HERO_BASE_URL permite otra URL loopback). Build,3casos y regresión F21 aprobados. Capturas en tmp/hero_carrusel_2026-12-04. Mantener Postman modo preview para conservar el catálogo demo local.


LOGO CON CUCHARA — 4 DICIEMBRE2026
BrandLogo utiliza el logo original completo de assets/logo.png del proyecto coming-soon, copiado sin editar a public/brand/artisano-logo.png. Aplicado a encabezado, pie, entrada y admin. Dos pruebas aprobadas: node --test tests/brand/logo.test.cjs; capturas en tmp/logo_cuchara_2026-12-04. Build y TypeScript aprobados.


HERO COMPLETO ROTATIVO — 4 DICIEMBRE2026
La rotación ahora cambia todo el banner: título, descripción, foto, acciones, fondo y separador. Sustituye la rotación anterior de imagen aislada. npm run test:hero:3casos revisados aprobados; build y regresión F21 aprobados. Altura estable ES/escritorio y EN/móvil, teclado, indicadores y contraste. Evidencia tmp/hero_completo_2026-12-04.

IMÁGENES ORDENADAS — 4 DICIEMBRE 2026
Las rutas históricas public/brand se sustituyen por public/images/brand (logos) y public/images/products (fotos de empaques). Las referencias de componentes y pruebas ya usan las rutas nuevas.
Originales: ../images, fuera de este repositorio. Consultar ../images/README.txt. Copias publicadas y versionables: public/images, con brand/, home/, products/, aboutUs/ y contact/. No hay sincronización automática: seleccionar la imagen del original, preparar la copia web cuando corresponda, colocarla en public/images y actualizar/verificar su referencia /images/<carpeta>/<archivo>.
Reutilizar las fotos de producto en products aunque aparezcan en el hero; home contiene únicamente recursos exclusivos de inicio. Nombres descriptivos en minúsculas con guiones. PDFs, referencias de diseño y capturas de IA no van en public/images; auxiliares en tmp/ de la raíz del proyecto. Los medios dinámicos de Strapi tienen un flujo aparte, todavía pendiente.

HERO CON TRANSICIÓN SLIDE — 4 DICIEMBRE 2026
npm run test:hero ejecuta seis casos. HERO-06 verifica desplazamiento horizontal del panel completo, entrada/salida en ambas direcciones, vuelta circular, clics rápidos, título e imagen desplazados juntos y preferencia de movimiento reducido, en escritorio/móvil. Las pruebas fuerzan no-preference para el recorrido animado y reduce para el alterno, independientemente del sistema operativo. Seis HERO, F21/F22 y build/TypeScript aprobados. Paneles inactivos con inert/aria-hidden; solo un h1 activo. Evidencia: tmp/hero_slide_2026-12-04. La posición de la página se conserva.

HERO CON FONDOS DEL CATÁLOGO — fotografías originales extraídas de ARTISANO HB.pdf, páginas9/6/10. Fuentes y procedencia en ../images/home/hero/README.txt; copias publicadas en public/images/home/hero. No se usó generación de imágenes. HeroCarousel utiliza escenas con fondo y alimento servido; HERO-01 comprueba rutas/carga/proporción/alt. Build y ocho HERO/HEADER aprobados. Capturas en tmp/hero_fondos_2026-12-04.

ACTUALIZACIÓN VISUAL COMPLETA — 4 DICIEMBRE 2026
Hero: fotografías panorámicas de fondo completo, degradado bajo texto claro y SVG superpuesto al borde inferior. Siete pruebas HERO, incluida cobertura de fondo y capa de texto. Fuentes derivadas y prompts: ../images/home/hero/wide/README.txt y tmp/hero_background_2026-12-04/prompts.json.
Tarjetas compartidas home/tienda: fotos originales del PDF, nombre, categoría, unidades, resumen y CTA. Dónde comprar es botón en header y hero. Avisos/sufijos Demo y otros textos de desarrollo retirados por petición del usuario; aislamiento local/noindex permanecen.
Pruebas: node --conditions=react-server --test --test-concurrency=1 tests/catalog/product-cards.test.cjs tests/hero/hero-carousel.test.cjs tests/site/header.test.cjs tests/preview/local-preview.test.cjs tests/preview/preview-guard.test.cjs:16/16 aprobados.
La suite pública tests/e2e usa configuración normal compose.test.yaml en3001; F02 exige que LOCAL_CATALOG_URL no exista. No ejecutar esa expectativa sobre el perfil visual de3000. Cobertura de23casos aprobada entre perfiles; restaurar Postman modo preview al terminar. Las pruebas modifican un modo global: no correr suites a la vez.
El perfil local ahora tiene7presentaciones distintas,3arepas/4empanadas; las pruebas normales conservan13fixtures. No hay precios, stock ni valoraciones comerciales. Evidencia tmp/product_cards_2026-12-04.


CMS EDITORIAL — 5 DICIEMBRE 2026
/admin incorpora Contenido de la web para cuentas con content.read; ES/EN,21secciones, formularios por campos, elementos repetibles y guardar/publicar/retirar. Consume backend real a través del BFF privado; CMS_URL opcional para lectura pública, en su ausencia STRAPI_URL. La web lee publicaciones sin caché; conserva diseño y catálogo. src/lib/web-content.ts centraliza lectura, web-content-shared.ts interpretación de bloques.
Medios actuales: rutas /images/ organizadas o enlaces HTTPS públicos con alt; no hay uploader. Newsletter editorial no habilita persistencia de suscriptores. Invitaciones/alta de personal y asignación segura de permisos reales continúan pendientes. Ver documento maestro sección62 para límites y roles.
DESARROLLO REAL CON STRAPI — 5 DICIEMBRE 2026
La configuración habitual compose.yaml + compose.preview.yaml ahora usa STRAPI_URL real y LOCAL_CATALOG_URL vacío. El nombre preview es histórico. No arrancar4312para ver la web; se conserva únicamente para suites aisladas. Iniciar backend con docker compose run --rm --use-aliases --service-ports --name artisano-backend-local backend npm run start para resolver backend desde la red; luego el frontend habitual. No compilar con un servidor compartiendo .next activo.
Catálogo real y contenido editorial publicados desde base local. npm run test:strapi compara tienda/fichas/ingredientes con la API local1337 y revisa desktop/mobile. No espera IDs de fixtures. Hero tienda editable en shop-hero. ProductDetailPage/ProductGallery y CSS modules consumen media/presentation/details de API; las tarjetas usan los mismos campos. Mantener mocks solo para pruebas; nuevas funcionalidades deben conectarse con Strapi desde el incremento correspondiente.
FICHA CON CARACTERÍSTICAS Y ACORDEONES
ProductFeatures muestra únicamente features de la API pública, nunca convierte ingredientes en sellos automáticos. ProductAccordions usa details/summary sin estadoJavaScript; ingredientes/alérgenos/conservación/envíos cerrados por defecto. Galería sticky soloescritorio. npm run test:product:layout verifica ES/EN320-1440, teclado y sinJS contra Strapi local. Referencia visual/capturas en tmp/product_accordions_2026-12-05, sin publicar como assets. No se crearon reseñas ni certificados ficticios.

LOCAL PURCHASE SIMULATION (2026-12-05)
Start isolated Strapi fixture server as described in backend README. Stop any frontend sharing the .next volume before building.
Build: docker compose -f compose.yaml -f compose.purchase-test.yaml run --rm frontend npm run build
Start: docker compose -f compose.yaml -f compose.purchase-test.yaml run --rm --service-ports --name artisano-frontend-local frontend npm run start
Open http://localhost:3000/es/tienda/arepa-queso . Add packs, open cart, continue to checkout, choose Usar datos ficticios de prueba, review delivery, then simulate approved or declined payment. English is available. Test banner is mandatory; no Stripe requests, real charges, shipments or email.
Server-only PURCHASE_BFF_SECRET in .env.local must match backend. Setup through backend scripts/setup-purchase.cjs. Do not prefix NEXT_PUBLIC_ or publish environment files. HttpOnly cart cookie; contents stored in PostgreSQL.
Browser suite: npm run test:purchase (Node24). Verifies persistent cart, server totals, approvals/declines, ownership, stock, coverage, US-state selector, CSRF, lost response after commit and same-key retry. Captures in root tmp/purchase_2026-12-05.
Return to normal catalog development: stop frontend and use compose.preview.yaml instead of compose.purchase-test.yaml. Never build while another server shares .next.

Google Maps: dirección de entrega
- Configurar GOOGLE_MAPS_BROWSER_KEY en .env.local y reiniciar Next.
- Habilitar Maps JavaScript API y Places API (New) en el proyecto de Google.
- Es una clave visible en el navegador: restringir por HTTP referrer a los dominios autorizados (y localhost/127.0.0.1 para desarrollo) y a esas APIs. No reutilizar PURCHASE_BFF_SECRET.
- El widget oficial conserva atribución Google, limita sugerencias a direcciones de USA y solicita únicamente addressComponents. No se solicitan coordenadas ni ubicación del dispositivo.
- Autocompleta calle, ciudad, estado, ZIP y apartamento si existe. Se pueden editar manualmente. Seleccionar una dirección invalida el cálculo anterior. Una selección incompleta limpia los campos anteriores, sin arrastrarlos.
- La cobertura, importes y autorización de compra siguen siendo decisión del backend. Google Autocomplete no certifica que el transportista entregue allí.
- Sin clave o ante un fallo, se mantiene el formulario manual; ante fallo aparece reintento explícito.
- Pruebas: node --test tests/catalog/google-address.test.cjs. Para google-address-browser.test.cjs iniciar el frontend con GOOGLE_MAPS_BROWSER_KEY=browser-sdk-fixture-not-a-real-key y el entorno aislado de compras. La prueba intercepta exclusivamente el script de Google con un SDK de prueba; no verifica el proveedor real ni requiere claves. Restaurar la configuración normal al terminar.
- Referencia: https://developers.google.com/maps/documentation/javascript/examples/places-autocomplete-addressform

DÓNDE COMPRAR
Rutas /es/compra-local y /en/where-to-buy. Directorio y textos consumen el espacio stores de Strapi; no se codifican comercios reales ni direcciones no confirmadas en el frontend. Administración: /admin > Contenido de la web > Puntos de venta, ES/EN. Cada elemento es un local; guardar borrador y publicar son acciones separadas. Identificador único, dirección completa y aprobación requeridos al publicar. Horario/teléfono opcionales. Coordenadas opcionales por pares: un local sin coordenadas aparece en listado y conserva Cómo llegar por dirección. Máximo 100 locales sujeto al límite de 128 KiB del formulario. El editor prepara y el administrador autorizado publica, con MFA y permisos explícitos.
Mapa Google Maps JavaScript API con puntos de la capa Data (sin Marker legado ni map ID de demostración). Usa GOOGLE_MAPS_BROWSER_KEY de .env.local, la misma clave de navegador restringida del checkout. Requiere Maps JavaScript API. Carga compartida y límite de tiempo; fallo de SDK o autenticación conserva listado y permite reintento. No pide geolocalización al visitante. Búsqueda local por nombre, dirección, ciudad, estado o ZIP; no calcula distancias/radios ni presupone existencias.
Datos ficticios exclusivamente en la base _test y con etiqueta visible; sin indicaciones hacia establecimientos ficticios. El directorio normal está vacío hasta recibir direcciones verificadas. La página solo se habilita para indexación cuando tiene locales reales publicados; las muestras no habilitan SEO.
Pruebas Node24: --test tests/site/stores.test.cjs tests/site/stores-browser.test.cjs (Strapi de compras de prueba con muestras). --test tests/site/stores-map-browser.test.cjs requiere frontend con GOOGLE_MAPS_BROWSER_KEY=browser-sdk-fixture-not-a-real-key: intercepta el script de Google con un SDK de prueba; no valida Google real. Restaurar configuración normal al terminar. Regresión de autocompletado: tests/catalog/google-address-browser.test.cjs.
Prueba de administración: backend helper staff-browser-server con CMS_BROWSER_TEST=true, base _test independiente y STAFF_BROWSER_BASE_URL=http://127.0.0.1:3000. Frontend usa ese backend en el puerto ya existente; ADMIN_TEST_BASE_URL=http://127.0.0.1:3000 node --test tests/admin/content.test.cjs. Nunca usar el helper en la base normal o la base de compras: limpia el contenido de su base aislada.

FILTRO TIENDA CON LOGOS
Consume retailers de Strapi: Todas, Key Food y Seed to Table, ambos habilitados. Próximamente es un estado informativo, no un botón deshabilitado ni una promesa de disponibilidad. Selector se combina con ciudad/ZIP y no mueve el viewport. Assets originales y fuentes: images/retailers, public/images/retailers/SOURCES.txt. Node24 --test tests/site/retailer-filter.test.cjs verifica8 vistas, carga de logos, selección con teclado, filtros AND, reset y sin overflow. Puntos se vinculan a la cadena con un selector en /admin. La relación con productos aún está pendiente.

DIRECTORIO RELACIONAL — 6 DICIEMBRE 2026
Strapi storeProducts y stores.items[].products alimentan filtros y surtido por local. Tienda+producto+ciudad/ZIP se combinan por AND; mapa recibe el mismo conjunto. Ficha abre directorio con ?product=UUID. Seed to Table visible Próximamente sin puntos inventados. /admin permite seleccionar productos por casillas y habilitar/ocultar cada local, guardando y publicando bajo permisos existentes. La asignación no representa stock en tiempo real. Ver backend/docs/api/store-products-contract.md y documento maestro78.


CONTACTO (2026-12-06)
Página ES/EN conectada al CMS y formulario con puente privado Next.js/Strapi, reCAPTCHA v3 y Resend. Entrega probada con proveedores HTTP simulados; sin claves el flujo falla de forma segura y conserva los campos. Reintentos idempotentes y concurrencia respaldados por PostgreSQL. No se han enviado correos reales.
Configuración: artisanobites_wp_backend/docs/api/contact-setup.md; contrato: artisanobites_wp_backend/docs/api/contact-contract.md (rutas relativas desde Proyecto). Faltan claves, remitente verificado, destinatario y prueba de recepción real. No publicar secretos ni usar los fixtures como datos comerciales.


AYUDA (2026-12-07): FAQ y Envíos/devoluciones tienen presentación bilingüe conectada a las secciones CMS existentes. Condiciones no confirmadas están en borrador privado de shipping; no publicarlas como política final. Edición y operación: Proyecto/artisanobites_wp_backend/docs/help-content.md (desde raíz del workspace). Frontend npm run test:help; pruebas y compilaciones correctas.


VENTAS ASISTIDAS (2026-12-07): /admin > Pedidos y ventas incluye alta manual, cliente nuevo/existente, cotización, confirmación y consulta únicamente en simulación. Requiere MFA, order.read y, para crear, order.create_assisted con rol operator/administrator. No se asignaron permisos a personal real ni se habilitaron cobros/envíos. Guía: Proyecto/artisanobites_wp_backend/docs/manual-sales.md desde raíz; contratos y pruebas incluidas.


SEGUIMIENTO (2026-12-07): preparación, despacho TEST- y entrega de ventas asistidas, en el mismo detalle de /admin. Requiere order.transition separado de order.create_assisted y MFA. Versiones, reintentos, historial y protección de notas. Guía: Proyecto/artisanobites_wp_backend/docs/order-fulfillment.md desde raíz. Únicamente simulación; no hay integración de transportista ni seguimiento del checkout público.

DOCKER LOCAL ACTUAL (2026-12-09): utilizar Proyecto/artisano.ps1 y Proyecto/compose.yaml desde la raíz del proyecto. Un único grupo artisano. Guía Proyecto/DOCKER - Operacion local.txt. No levantar copias paralelas con los Compose heredados. start/stop/status/logs/build disponibles. Los datos y dependencias permanecen en volúmenes externos.
