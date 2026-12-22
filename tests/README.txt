ARTISANO | PRUEBAS REPRODUCIBLES DEL FRONTEND
2 de diciembre de 2026

Preparación:
- Node 24, Docker Compose, Chrome/Chromium y Postman CLI >=1.70.
- npm ci en esta carpeta. Si se instala en Windows para ejecutar las pruebas host, se usa la instalación de Node 24; el backend/frontend siguen ejecutándose en Docker. No instalar paquetes globalmente.
- CHROME_PATH permite indicar el ejecutable de Chrome. Por defecto Windows: C:/Program Files/Google/Chrome/Application/chrome.exe; Linux: /usr/bin/chromium.

Terminal 1 (desde la raíz del frontend):
postman simulation run postman/simulations/frontend.sim.yaml --port 4312 --no-history --output ndjson
No necesita cuenta ni publicación. Los datos de ejemplo solo están en el mock local, no en Strapi/PostgreSQL ni en el sitio normal.
El miembro catalog se consume por http://host.docker.internal:4312/catalog/ desde Docker; el cliente conserva ese prefijo de configuración. En Linux configurar host.docker.internal con host-gateway si el entorno lo requiere.

Preparar frontend (no compilar y servir simultáneamente sobre el mismo .next):
docker compose run --rm frontend npm ci --no-audit --no-fund
docker compose run --rm frontend npm run build
docker compose -f compose.test.yaml up -d

Ejecutar (host, con Node 24 y dependencias locales instaladas):
npm run test:e2e
E2E_BASE_URL por defecto http://127.0.0.1:3001.
E2E_SIMULATION_URL por defecto http://127.0.0.1:4312/catalog.
Capturas/reportes auxiliares en ../../tmp/frontend_mapa_2026-12-02 o E2E_ARTIFACT_DIR.
La suite verifica contexto e idioma, navegación, categorías, búsqueda/paginación, producto ES/EN, escape de HTML, formulario, errores, timeout, recuperación, 404 y ausencia de exposición de /admin.
No verifica autorización privada/MFA porque esos flujos siguen pendientes. No demuestra capacidad de producción ni cobros/envíos reales.

Cierre:
docker compose -f compose.test.yaml stop
Detener la simulación con Ctrl+C. No eliminar volúmenes para actualizar el proyecto.

Pruebas del servicio real, por separado en ../artisanobites_wp_backend:
docker compose run --rm -e DATABASE_NAME=artisano_catalog_test backend npm run test:integration
Estas pruebas establecen aislamiento de publicación, restricciones de PostgreSQL y filtro de categoría. La simulación solo prueba al consumidor bajo ese contrato.

Los modos normal/empty/unavailable/slow son controles exclusivos del servidor de pruebas local. Son globales al proceso para compartirlos entre el conductor y el frontend; las pruebas se ejecutan en serie y reinician modo antes de cada caso. Nunca se agrega un modo de pruebas al frontend de producción ni se apunta un despliegue real al simulador.

DIAGNÓSTICO ADMIN CATEGORÍAS
npm run test:admin:categories
Prueba separada sin simulación, preview local3000: confirma que admin/categorías aún no existe (404 en cinco rutas). No aprueba acciones privadas ni permisos. Resultados y pendientes: ../artisanobites_wp_backend/tests/ADMIN-CATEGORIAS.txt desde la raíz frontend. Evidencia en tmp/admin_categorias_2026-12-02. Reemplazar este diagnóstico de ausencia por flujos reales cuando se implemente el admin.

RESTO DE ADMIN: DIAGNÓSTICO POR MÓDULO
PowerShell: $env:ADMIN_MODULE='orders'; npm run test:admin:module
Claves:products,orders,shipping,stores,taxes,newsletter,customers,finances. Ejecutar una y esperar resultado antes de la siguiente. Preview3000/backend1337locales; sin mocks, soloGET. Hosts externos rechazados. Diagnóstico actual verifica ausencia404, no CRUD/RBACaprobado; reemplazar baseline cuando se implemente. Matriz/limitaciones:backend/tests/ADMIN-RESTO-MODULOS.txt. Auxiliares en tmp/admin_resto_2026-12-02.


ADMIN REAL AISLADO ? 3 DICIEMBRE 2026
Ver ../artisanobites_wp_backend/tests/STAFF-ACCESS.txt desde ra?z Proyecto para pasos completos de preparaci?n, build sin servidores, helper de fixture, compose.staff-test.yaml y npm run test:admin:access. Siete casos secuenciales, requieren identidad nueva del helper en cada ejecuci?n. No corren contra usuarios reales. Cerrar QA antes de restaurar preview normal; puerto3001 compartido con QA p?blico. El smoke test:admin:categories comprueba /admin200 y ausencia de rutas de escritura; no acredita CRUD ni reemplaza los siete flujos de acceso.

Verificaci?n home categor?as 3 diciembre2026: build/TypeScript y23/23pruebas p?blicas aprobadas, incluidos F22/F23. Capturas desktop/m?vil revisadas; evidencia tmp/home_categorias_2026-12-03. Cat?logo simulado, sin cambios de contrato backend.


HOME SIETE PRODUCTOS ? 3 DICIEMBRE2026
F02/F19/F21/F22/F23 cubren la ampliaci?n a7, filas reales4+3centradas en ES/EN, selecci?n y retorno a Todos, menos productos disponibles, recarga, m?vil y vac?o/fallo/recuperaci?n. Ejecuci?n dirigida: node --test --test-concurrency=1 --test-name-pattern="F02|F19|F21|F22|F23" tests/e2e/public-site.test.cjs, con la simulaci?n y compose.test.yaml ya descritos. Evidencia tmp/home_siete_2026-12-03.


CORRECCIÓN: SECCIÓN QUÉ SE TE ANTOJA HOY
Se reemplazan sus tarjetas grandes por los filtros compactos y el listado de siete productos. Se retira el segundo bloque de productos. F22 comprueba la sección exacta, ausencia de .family-card/.family-grid y bloque único; F21 conserva cuatro separadores decorativos. Evidencia tmp/home_antojo_2026-12-03.


VISTA LOCAL DEMO: ver README raíz y npm run test:preview. Cuatro flujos en tests/preview/local-preview.test.cjs y una guardia en preview-guard.test.cjs. Esta última usa condición react-server para importar el módulo server-only bajo Node24. La configuración pública normal conserva su suite aparte. No se ejecutaron compras ni pruebas AWS.


HERO CON CARRUSEL — 4 DICIEMBRE2026
Tres imágenes originales, navegación manual circular con flechas laterales, tres indicadores, teclado y accesibilidad ES/EN. npm run test:hero ejecuta3casos de navegador contra127.0.0.1:3000 (HERO_BASE_URL permite otra URL loopback). Build,3casos y regresión F21 aprobados. Capturas en tmp/hero_carrusel_2026-12-04. Mantener Postman modo preview para conservar el catálogo demo local.


LOGO CON CUCHARA — 4 DICIEMBRE2026
BrandLogo utiliza el logo original completo de assets/logo.png del proyecto coming-soon, copiado sin editar a public/brand/artisano-logo.png. Aplicado a encabezado, pie, entrada y admin. Dos pruebas aprobadas: node --test tests/brand/logo.test.cjs; capturas en tmp/logo_cuchara_2026-12-04. Build y TypeScript aprobados.


HERO COMPLETO ROTATIVO — 4 DICIEMBRE2026
La rotación ahora cambia todo el banner: título, descripción, foto, acciones, fondo y separador. Sustituye la rotación anterior de imagen aislada. npm run test:hero:3casos revisados aprobados; build y regresión F21 aprobados. Altura estable ES/escritorio y EN/móvil, teclado, indicadores y contraste. Evidencia tmp/hero_completo_2026-12-04.

DESPLAZAMIENTO ESTABLE DEL HOME — 4 DICIEMBRE 2026
npm run test:hero ejecuta ahora cinco pruebas. HERO-04 comprueba scrollX/scrollY sin variación al usar flechas, indicadores y teclado en ES/EN, escritorio 1440 y móvil 390; la sección de productos tampoco cambia de posición entre banners. HERO-05 comprueba filtros y retorno a Todos sin desplazamiento, en ambos anchos. Ambas regresiones fallaron antes del arreglo. Build/TypeScript y las cinco HERO aprobados; F21/F22/F23 aprobadas. Mantener el catálogo Postman en modo preview tras la suite pública.

HERO CON TRANSICIÓN SLIDE — 4 DICIEMBRE 2026
npm run test:hero ejecuta seis casos. HERO-06 verifica desplazamiento horizontal del panel completo, entrada/salida en ambas direcciones, vuelta circular, clics rápidos, título e imagen desplazados juntos y preferencia de movimiento reducido, en escritorio/móvil. Las pruebas fuerzan no-preference para el recorrido animado y reduce para el alterno, independientemente del sistema operativo. Seis HERO, F21/F22 y build/TypeScript aprobados. Paneles inactivos con inert/aria-hidden; solo un h1 activo. Evidencia: tmp/hero_slide_2026-12-04. La posición de la página se conserva.

FAVICON — node --test tests/brand/favicon.test.cjs: verifica formatos, tamaños y metadatos en /, /es, /en y /admin sobre el servidor local. Build/TypeScript y FAVICON-01 aprobados. Iconos compartidos mediante src/lib/site-icons.ts.

MENÚ FIJO — node --test tests/site/header.test.cjs ejecuta HEADER-01/02. La nueva regresión comprueba encabezado sticky en ES/EN y escritorio/móvil, distintos puntos de scroll incluido el pie, espacio de anclas, menú móvil y navegación. Ambos HEADER y seis HERO aprobados, junto con build/TypeScript. Auxiliares en tmp/menu_fijo_2026-12-04.

CORRECCIÓN SLIDE VISIBLE: sustituye la expectativa anterior de HERO-06 bajo reduce. El usuario solicita slide visible en su equipo, cuya preferencia real es reduce; el hero manual usa keep-motion y excepción CSS específica. HERO-06 exige transform450ms/dos animaciones también en ese caso. Seis HERO y dos HEADER aprobados, build/TypeScript aprobados. Verificación sin emulación y evidencia en tmp/hero_slide_visible_2026-12-04.

HERO CON FONDOS DEL CATÁLOGO — fotografías originales extraídas de ARTISANO HB.pdf, páginas9/6/10. Fuentes y procedencia en ../images/home/hero/README.txt; copias publicadas en public/images/home/hero. No se usó generación de imágenes. HeroCarousel utiliza escenas con fondo y alimento servido; HERO-01 comprueba rutas/carga/proporción/alt. Build y ocho HERO/HEADER aprobados. Capturas en tmp/hero_fondos_2026-12-04.

SEPARADORES SVG: F21 exige SVG en todos los tonos, incluido paper, ancho completo,32/24px y sin border/stroke; featured-section sin borde superior. Sustituye la expectativa antigua de paper1px/sin SVG. Build, F21 y HERO-04/05 aprobados. Evidencia tmp/separadores_svg_2026-12-04.

ACTUALIZACIÓN VISUAL COMPLETA — 4 DICIEMBRE 2026
Hero: fotografías panorámicas de fondo completo, degradado bajo texto claro y SVG superpuesto al borde inferior. Siete pruebas HERO, incluida cobertura de fondo y capa de texto. Fuentes derivadas y prompts: ../images/home/hero/wide/README.txt y tmp/hero_background_2026-12-04/prompts.json.
Tarjetas compartidas home/tienda: fotos originales del PDF, nombre, categoría, unidades, resumen y CTA. Dónde comprar es botón en header y hero. Avisos/sufijos Demo y otros textos de desarrollo retirados por petición del usuario; aislamiento local/noindex permanecen.
Pruebas: node --conditions=react-server --test --test-concurrency=1 tests/catalog/product-cards.test.cjs tests/hero/hero-carousel.test.cjs tests/site/header.test.cjs tests/preview/local-preview.test.cjs tests/preview/preview-guard.test.cjs:16/16 aprobados.
La suite pública tests/e2e usa configuración normal compose.test.yaml en3001; F02 exige que LOCAL_CATALOG_URL no exista. No ejecutar esa expectativa sobre el perfil visual de3000. Cobertura de23casos aprobada entre perfiles; restaurar Postman modo preview al terminar. Las pruebas modifican un modo global: no correr suites a la vez.
El perfil local ahora tiene7presentaciones distintas,3arepas/4empanadas; las pruebas normales conservan13fixtures. No hay precios, stock ni valoraciones comerciales. Evidencia tmp/product_cards_2026-12-04.

TRANSICIONES DE COLOR — tests/site/section-transitions.test.cjs verifica a1920/1440/390px que las ondas conectan exactamente los fondos de las secciones contiguas, sin huecos/franjas; productos crema, ingredientes beige, historia turquesa. SectionDivider usa from/to y viewBox1200x80, alto80/56px. F21 actualizada y siete HERO aprobados junto a la prueba nueva; build/TypeScript aprobados. Capturas tmp/section_transitions_2026-12-04. Sustituye las alturas32/24 y el tono único anteriores.

CTA Y TEXTO DEL HERO — 4 DICIEMBRE 2026
HEADER-03 verifica CTA de puntos de venta al extremo derecho en desktop1440/1024 y al final del menú móvil390, enlaces ES/EN, opacidad y contraste de CTA naranja/turquesa. HERO-08 evalúa contraste conservador del degradado sobre base blanca para título y descripción en tres slides/dos idiomas/tres anchos: mínimo6.43:1; peso900 y descripción>=18px. Los gradientes computados del navegador pueden omitir180deg y los porcentajes extremos0/100, por lo que el test reconoce esos valores implícitos.
Build/TypeScript,13casos dirigidos HERO/HEADER/CARDS y F21 aprobados. Evidencia tmp/cta_color_2026-12-04 y tmp/hero_legibility_2026-12-04. Mantener la fuente exacta Marker Felt como pendiente si no se dispone de una versión apta para incrustación; no se publica el TTF entregado con fsType2.

NEWSLETTER — 5 DICIEMBRE 2026
node --test tests/site/newsletter.test.cjs: dos casos ES escritorio1440 y EN móvil390, validación, consentimiento, estado de servicio pendiente, conservación/reintento sin envíos ni falso éxito, enlace de privacidad y ausencia de desbordamiento. Build y ambos casos aprobados. Evidencia tmp/newsletter_2026-12-05.

FOOTER INTEGRADO — node --test tests/site/footer-layout.test.cjs tests/site/newsletter.test.cjs. Tres casos aprobados. Layout ES/EN a320/390/768/1024/1440px: newsletter en la misma cuadrícula, columnas/orden responsive, sin colisiones/desbordamiento, correo de ancho útil y enlaces/botones con alto>=44px. Capturas tmp/footer_layout_2026-12-05. Build aprobado.

HOME — 5 DICIEMBRE 2026: node --test tests/catalog/product-cards.test.cjs tests/site/section-reveal.test.cjs. Cuatro casos aprobados. Home sin etiqueta de cantidades en ES/EN y filtros; tienda conserva presentación. Cuatro secciones con aparición única, scroll estable, contenido visible bajo movimiento reducido y sin JavaScript. Build/TypeScript aprobado.

FOTO ALTERNATIVA — tests/catalog/product-hover.test.cjs: dos casos aprobados (ES/EN, mouse/salida, teclado, tamaño estable, productos con una foto, imagen secundaria fallida y navegación táctil). Tres casos product-cards y PREVIEW-GUARD también aprobados. Las pruebas de imágenes principales seleccionan .product-image-primary, sin contar secundarias decorativas. Build/TypeScript aprobado. Evidencia tmp/product_hover_2026-12-05. El guard requiere node --conditions=react-server --test tests/preview/preview-guard.test.cjs.

INGREDIENTES — tests/site/ingredients.test.cjs: dos casos aprobados, ES/EN, ocho bloques, siete recetas completas, alérgenos declarados/pendientes, teclado, anclas, meta descripción/canonical y responsive320/390/768/1440 con receta larga abierta; navegación desde Home/footer. También aprobados section-transitions y section-reveal (cuatro casos totales). Build/TypeScript aprobado. Fuente Excel verificada con openpyxl en lectura contra snapshot de src/content/product-ingredients.json, F7:G13; evidencia tmp/ingredients_2026-12-05/source-verification.json y capturas desktop/móvil. Español traducido para revisión final, sin claims generales ni publicación. API/CMS no modificados.

SOCIAL — tests/site/home-social.test.cjs y section-reveal/section-transitions: cuatro casos aprobados, build/TypeScript aprobado. ES/EN320/390/768/1440, reseñas ejemplo etiquetadas solo preview, fotos/enlaces4, nueva pestaña segura y accesible, cero scripts/requests de Instagram al cargar, orden final de bloques, seis apariciones y cinco ondas. SOCIAL-PUBLIC requiere servidor normal compose.test.yaml3001 sin LOCAL_CATALOG_URL (la ausencia de ejemplos se comprueba en el navegador); preview3000 para otros casos. No ejecutar build con servidores activos. QA cerrado después, preview sigue activo. Evidencia tmp/home_social_2026-12-05.

REDISEÑO INGREDIENTES HOME — tests/site/home-ingredients.test.cjs: composición con fotos alineadas y texto/CTA, vino de marca, contraste texto/botón>=4.5, foco, anchos320/390/768/1440/1920 ES/EN, alturaCTA44, sin overflow y navegación correcta. La igualdad de fotos tolera0.1px por redondeo CSS. Junto a ingredients (dos casos), transiciones y aparición: cinco casos aprobados. Build/TypeScript aprobado. Evidencia tmp/home_ingredients_2026-12-05. Ondas crema/vino/turquesa; página completa Ingredientes sin rediseño.

CORRECCIÓN REVEAL — section-reveal ahora tiene dos casos (no-preference/reduce), mide duración>=650ms y frame intermedio real con opacidad/transform/getAnimations, repetición al reentrar, seis secciones, scroll estable y sinJS visible. El usuario exige efectos visibles: keep-motion en contenedores excluye la regla importante de base.css por capas; transición650ms!important solo Home. Observer sobre sección estable, anima hijo. Build y cuatro casos reveal(2)/home-ingredients/transitions aprobados. NativeChrome reduce=true confirmado con duración0.65s. Evidencia tmp/reveal_fix_2026-12-05. Capturas del bloque esperan opacidad1; captura completa aplica estilo temporal en página de prueba para mostrar todo el contenido.

IMAGE-MOTION — tests/site/image-motion.test.cjs: dos casos ES normal/EN reduce. Instagram escala1.025/600ms, foco/hover/salida; producto escala1.02/600ms y opacidad400ms. Mide frames intermedios/getAnimations, límites, retorno, tarjeta y scroll estables. Preparación con scroll instantáneo y mouse.move sobre foto visible evita auto-scroll del runner; alturas con tolerancia0.1px. Ambos aprobados junto a dos product-hover. Build/TypeScript aprobado. Datos de movimiento tmp/image_motion_2026-12-05. keep-motion únicamente en fotos de productos/Instagram, por preferencia expresa del usuario.

FOOTER SOCIAL — footer-layout ampliado comprueba dos iconos SVG de44px en diez escenarios ES/EN320-1440, accesibilidad y destino/nueva pestaña segura de Instagram, sin colisiones. Junto a newsletter: tres casos aprobados y build aprobado. Facebook preparado como icono no interactivo hasta recibir URL oficial (pregunta pendiente), no existe enlace supuesto. Capturas tmp/footer_layout_2026-12-05 actualizadas.


CMS / ADMIN
tests/admin/content.test.cjs prueba navegador con Strapi/Postgres reales y usuario aislado con MFA. Primero compilar backend y frontend; no ejecutar build con un servidor que comparta .next activo. Arrancar backend helper tests/helpers/staff-browser-server.cjs con DATABASE_NAME=artisano_catalog_test, CMS_BROWSER_TEST=true, nombre artisano-staff-qa y puerto1338; frontend compose.staff-test.yaml en3001. El helper genera tmp/backend/cms-browser-fixture.json sin imprimir credenciales y lo elimina al detenerse. Luego node --test --test-concurrency=1 tests/admin/content.test.cjs. Requiere fixture nuevo en cada ejecución, Chrome y Node24. La prueba mantiene el editor como pestaña activa para que Chrome no suspenda requestAnimationFrame al consultar una segunda pestaña pública. Cinco casos aprobados; capturas auxiliares en tmp/cms_2026-12-05.

NOSOTROS: Node24 --test tests/site/about-content.test.cjs (3 casos: retirado/deshabilitado, vacio/escape, CMS ausente) y --test tests/site/about-page.test.cjs (Strapi real con about publicado ES/EN; 320/390/768/1440, titulo claro, fotos, separadores SVG, navegacion y movimiento reducido). Capturas completas esperan final real de las animaciones, sin forzar estilos: tmp/about_2026-12-06. Regresiones tests/site/home-story.test.cjs y tests/site/section-reveal.test.cjs. Actualizacion editorial local: backend npm run compile y REFRESH_ABOUT=2026-12-06 node scripts/refresh-about.cjs. Repetir no sobrescribe cambios del editor. El helper no reinicia inventario.

DÓNDE COMPRAR — npm run test:stores (Node24; muestras en Strapi aislado). stores.test.cjs cubre búsqueda normalizada, datos incompletos/coordenadas y URL de indicaciones. stores-browser.test.cjs cubre8 vistas ES/EN320/390/768/1440, búsquedas ciudad/ZIP, vacío/reset, muestras identificadas y sin indicaciones falsas; evidencia tmp/stores_2026-12-06. stores-map-browser.test.cjs requiere clave de fixture en el entorno del servidor frontend: intercepta SDK de Google, prueba puntos, selección sin desplazamiento, filtros, fallo/reintento y error de autenticación. No prueba proveedor real. content.test.cjs ahora tiene6 casos y23 espacios; nuevo caso de locales guarda borrador, exige aprobación, publica y quita un local usando MFA real contra Strapi/Postgres aislados. Usa helper con STAFF_BROWSER_BASE_URL y ADMIN_TEST_BASE_URL http://127.0.0.1:3000 para reutilizar puerto existente. No usar helper en bases que se deban conservar.

LOCALES Y SURTIDO — 6 DICIEMBRE 2026
tests/site/store-products-browser.test.cjs usa Strapi aislado1338 y frontend3000. Requiere tres locales ficticios normalizados y setup-location-assortment.cjs (solo *_test). Valida filtros tienda+producto+ZIP, surtido desplegable, vacíos/reset, URL desde ficha, noindex y ES/EN320/390/768/1440. tests/site/stores.test.cjs incluye intersección producto/cadena/ciudad y surtido desconocido. tests/admin/content.test.cjs valida casillas de7productos, persistencia y publicación con MFA. tests/site/stores-map-browser.test.cjs requiere clave ficticia temporal y SDK interceptado: valida mismos resultados por producto, selección, fallo y recuperación; restaurar configuración normal al terminar. No usar una clave real en estos tests ni alterar inventario de compra para preparar locales.

INGREDIENTES — contraste de marca, 6 diciembre2026
node --test --test-concurrency=1 tests/site/ingredients.test.cjs tests/site/ingredients-contrast.test.cjs
Frontend3000/Strapi1338 de compra aislada. Ocho viewportsESEN320/390/768/1440: fondos diferenciados, contraste de textos y CTA>=4.5:1, transiciones SVG, tarjetas, lectura/teclado de desplegables y no overflow. Incluye7recetas/allergenos/SEO y enlaces Home/footer. Pruebas/capturas tmp/ingredients-contrast-tests.txt y tmp/ingredients_contrast_2026-12-06. No cambia contenido ni inventario.

APARICIÓN INDIVIDUAL INGREDIENTES — 6 diciembre2026
node --test --test-concurrency=1 tests/site/ingredient-card-motion.test.cjs tests/site/ingredients-contrast.test.cjs
El test normal fuerza prefers-reduced-motion:no-preference para probar fotogramas intermedios y desfases, independientemente de Windows. Alternos: reduce inicial/cambio dinámico, sinJS. Valida que todas las tarjetas quedan visibles, no hay saltos ni cambio de geometría; los PNG se toman tras revelar cada tarjeta mediante scroll real. No forzar visibilidad por CSS en esta prueba de movimiento. Evidencia tmp/ingredient_card_motion_2026-12-06.


Contacto: tests/site/contact.test.cjs contiene siete flujos con proveedores HTTP simulados y SDK de mapa simulado; requiere el entorno aislado descrito en el contrato del backend. tests/site/contact-local.test.cjs comprueba la configuraci?n normal sin proveedores: ES/EN, ocho tamaños/idiomas, SEO, fallo seguro y privacidad sin JavaScript. No usar claves reales con fixtures. Evidencia: tmp/contact_2026-12-06 en la raíz del workspace. Capturas *-sdk-simulado.png no representan Google Maps real; las capturas sin ese sufijo corresponden al entorno normal.


Ayuda (2026-12-07): npm run test:help ejecuta tests/site/help-pages.test.cjs contra frontend3000 y CMS1338 normal. Dos casos cubren16 combinaciones FAQ/envíos ES/EN 320/390/768/1440: contenido publicado, ausencia de borrador, acordeones por teclado y sinJS, contraste, SEO y navegación. Capturas tmp/help_2026-12-07. No necesita SDK ni claves de proveedores.


Ventas asistidas: npm run test:admin:sales requiere exclusivamente el servidor tests/helpers/manual-sales-browser-server.cjs con base artisano_manual_sales_browser_test, MFA real de fixtures y frontend3000. No ejecutarlo contra compras existentes: solo el helper crea fixtures. Cinco casos y capturas en tmp/manual_sales_2026-12-07. Backend npm run test:manual-sales en base aislada cubre8 casos HTTP y reinicio. Archivo temporal de sesión Postman se elimina al terminar; no guardar credenciales en repo.


Seguimiento: npm run test:admin:fulfillment requiere helper manual-sales-browser-server.cjs con SALES_FULFILLMENT_TEST=true y exclusivamente artisano_manual_sales_browser_test. Agrega perfil logístico y pedido inglés ficticio para Postman; no ejecutar contra compras existentes. Cinco casos de navegador; backend npm run test:fulfillment en base aislada cubre7 casos. Capturas tmp/fulfillment_2026-12-07. La colección fulfillment modifica exclusivamente el pedido de fixture e incluye9 comprobaciones; retirar archivos temporales de sesión al terminar.

Políticas: npm run test:admin:policies con ADMIN_TEST_BASE_URL=http://127.0.0.1:3000 y helper staff-browser-server.cjs CMS_BROWSER_TEST=true en base aislada artisano_policy_browser_test. Esperar servidor listo y cms-browser-fixture.json antes de ejecutar; el helper reinicia contenido CMS, nunca usar base comercial. Cuatro flujos: borrador/publicación e idiomas, reordenamiento, conflicto/recarga/retirada, cuatro tamaños y HTML literal seguro. Guía backend/docs/policies.txt. Evidencia y capturas tmp/policies*.

Nosotros, cinco secciones: tests/site/about-content.test.cjs (4 render), tests/site/about-page.test.cjs (ES/EN y cuatro tamaños), npm run test:admin:about (2 flujos CMS con fixture CMS_BROWSER_TEST aislado). Ver backend/docs/about-structure.txt. Evidencias tmp/about-structure*.log; capturas tmp/about_structure_2026-12-07.

Cookies: npm run test:cookies (6 casos unitarios). npm run test:cookies:browser (5 flujos, ES/EN y cuatro tamaños), COOKIE_TEST_BASE_URL opcional. El caso de SDK requiere frontend con GOOGLE_MAPS_BROWSER_KEY=cookie-test-public-placeholder y backend de compras _test. Todo Google se intercepta con stand-in, sin clave real. Regresión google-address-browser.test.cjs respeta COOKIE_TEST_BASE_URL y acepta explícitamente las cookies antes de probar Maps. Ver docs/cookie-consent.txt.

FAQ unificada: npm run test:faq (5 casos de búsqueda/render) y npm run test:help (4 flujos UI contra frontend3000/CMS1338). Envíos es grupo de FAQ, rutas antiguas308 a#shipping, lectura sinJS. Mantiene8 preguntas generales y4 orientaciones publicadas sin tomar borradores. Diseño actualizado con hero interior compartido, identidad del Home, ambos grupos visibles desde el inicio, anclas por tema, acordeones por teclado y una sola acción de contacto. Verifica buscador antes de760px, recuento singular/plural, clear y recuperación del foco, sin overflow ES/EN320/390/768/1440. Capturas tmp/faq_2026-12-08. Guía backend/docs/help-content.md actualizada.

Correos: npm run test:admin:emails. Fixture aislado CMS artisano_email_browser_test en1338; prueba MFA, borrador/activación, vista previa, conflicto, respuesta perdida y ES/EN320/390/768/1440. No usar el fixture contra datos normales. Guía backend/docs/email-templates.md.


Heroes interiores: Node24 --test tests/site/interior-heroes.test.cjs tests/site/help-pages.test.cjs. Frontend3000 y CMS publicado existente, sin modificar datos. Ocho páginas ES/EN en320/390/768/1440: altura480px sobre760px y460px en móvil, transición de ondas incluida, texto/CTA completo, sin overflow y Home independiente. Google interceptado; no necesita claves reales. Capturas tmp/interior_heroes_2026-12-08. Al cambiar alturas compartidas, conservar estas comprobaciones y actualizar la expectativa de posición del buscador FAQ.

Stripe: npm run test:stripe requiere fixture aislado artisano_stripe_browser_test en1338, provider Stripe synthetic apuntando a Postman4360. Ver backend/docs/stripe-checkout.md; no ejecutar contra claves reales. API backend8casos, UI4flujos, prod live rechazado.


Tienda integral (8 diciembre2026): npm run test:store contra frontend3000 y backend habitual de compras en modo de prueba, con siete productos de prueba y mini-empanada-carne agotada. Comprueba15 casos UI (catálogo11 y carrito/checkout4), ES/EN y tamaños320–1440, sin iniciar pago ni enviar correos. Producto/stock son los fixtures aprobados para pruebas, no datos de producción. No ejecutarlo sobre inventario comercial. Incluye consentimiento explícito, enlaces según contenido CMS, filtros combinados/sinJS, cantidades, vacío, cobertura Florida/51 opciones, seguridad BFF y respuesta perdida con comando estable. Para Stripe usar aparte test:stripe EXCLUSIVAMENTE con proveedor sintético y Postman4360; no se acredita tarjeta/3DS real. Revisión40 casos +Postman4 aserciones, informe tmp/store-qa-report.txt. No se requiere rebuild para cambios solo en pruebas.


Pasarela integrada (8 diciembre2026): test:stripe ahora prueba5 flujos Embedded Checkout en stripe-checkout.test.cjs. SDK externo modelado explícitamente: montaje ES/EN1440/390, recarga misma sesión, pago firmado/propiedad, cancelación, respuesta perdida, fallo de SDK y CSRF. Requiere provider synthetic +Postman4360 y base de fixture nueva o limpia; nunca usar datos/claves comerciales. Regresión API8 mantiene permisos/reservas y comprueba clientSecret propietario y ausente de GET pedido. Prueba REAL independiente: formulario visible desktop/mobile y tarjeta4242 sandbox aprobada, webhook genuino completed/paid/carrito0; capturas tmp/gateway_real_2026-12-08. NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ahora se usa para el SDK oficial y requiere rebuild al cambiar.


Compra ampliada (8 diciembre2026): nuevas test:stripe:sandbox (6 flujos REALES sandbox) y test:checkout:browsers (6 motores/configuraciones). Requieren Node24/Windows, Docker, STRIPE_SANDBOX_BROWSER_TEST=true y backend1338 con base NUEVA artisano_stripe_sandbox_<run>_test sembrada por purchase-browser-server.cjs y claves test del mismo sandbox que pk_test frontend. Guard bloquea la base habitual para no agotar su stock. No ejecutar ambas suites con un fixture que ya agotó productos. Cookies de terceros se restringen con CDP; no se eluden CAPTCHA.
Instalación de motores en el host: node node_modules/playwright/cli.js install firefox webkit. Chrome y Edge deben estar instalados. Playwright1.65.2 es dependencia de desarrollo. Emulación WebKit/iPhone y Chrome/Pixel7 no acredita dispositivos físicos ni Safari real. Los scripts no envían correos ni generan envíos.
La prueba real conserva las cookies solo en memoria al reiniciar Chrome, usa exclusivamente tarjetas oficiales de prueba y cancela sus pedidos pendientes al terminar. stripe-sandbox-report.cjs del backend audita sesiones/eventos/stock sin imprimir secretos ni datos de clientes. Nunca resetear la base habitual para repetir estos tests.
Postman backend store-load:20VU, fixed,1min, runner local, p95<1000ms/error_rate<1%; workload solo lectura con pausa150ms. Resultados y límites en tmp/qa-complete-report.txt.

2026-12-08 — Pedidos web en /admin: npm run test:admin:web-orders. Requiere frontend compilado y backend tests/helpers/web-admin-browser-server.cjs en1338 con DATABASE_NAME=artisano_web_admin_browser_test, PURCHASE_TEST_MODE=true, PURCHASE_PAYMENT_PROVIDER=local. Nunca usar inventario habitual. Fixture genera usuarios ficticios MFA y pedidos web persistidos; no llama a Stripe ni demuestra un cobro nuevo. Tres flujos: pago pendiente bloqueado/completar entrega, viewerEN+320–1440+Postman2/2, respuesta perdida/reintento idempotente con perfil logístico sin crear ventas. Capturas tmp/web_admin_2026-12-08. El helper borra credenciales temporales al recibir SIGTERM.

Correos107: npm run test:order:emails con helper backend tests/helpers/order-mail-browser-server.cjs, baseaislada artisano_order_mail_browser_test, puerto1338, ORDER_EMAIL_DELIVERY=off y frontendcompilado. Dos flujos MFA: estado privado de correos de preparación y activación de plantilla conectada por administrador. Incluye colección Postman order-mail2lecturas/2aserciones; credenciales temporales eliminadas. Capturas tmp/order_mail_2026-12-08. No prueba entrega real.

CTA110 (2026-12-09): npm run test:ctas. Requiere frontend compilado en3000. Cuatro casos: contrato visual en11páginasES incluida ficha/carrito/checkout; hover y foco de menú/hero/footer; cinco páginasEN en320/390/768 sin overflow; validación local de newsletter y consentimiento. No envía formularios válidos ni realiza compras. Capturas tmp/cta_2026-12-09. Definición compartida src/app/cta.css, clase brand-cta y defaultdeButton; mantener en próximos CTA.

Filtros111 (2026-12-09): npm run test:filters:scroll. Dos casos navegador ES1440/EN390: aplicar atributos, cambiar categoría, búsqueda sin resultados, limpiar; conserva scrollY (tolerancia2px) y documento sin recarga. Verifica persistencia de filtros y GET funcional sin JavaScript (este fallback usa navegación nativa). Sin compras ni envíos de formularios de contacto. Requiere web compilada en3000. Prueba de fotos existente tests/catalog/product-hover.test.cjs: segunda imagen, teclado, fallo de descarga y uso táctil. Informe tmp/filter-scroll-browser-final.log.

Nosotros112 (2026-12-09): node --test --test-concurrency=1 tests/site/about-content.test.cjs tests/site/about-page.test.cjs. Cuatro casos de selección CMS (publicado/retirado/vacío/fallback/orden y equipo opcional) y suite navegador ES/EN320/390/768/1440. Conserva cuatro bloques publicados; fotos sin solapar texto, redondeadas, hero compartido y CTA alineado, cuatro colores y separadores SVG, imágenes/alt, movimiento reducido y navegación. Capturas tmp/about-alignment. No ejecutar prueba admin de publicación sobre CMS habitual para una revisión visual.

CTA113: npm run test:ctas ahora incluye cinco casos. Contrato actualizado a texto claro #FFFAF3 y naranja #BF4B00, hover #A94000; incluye Ver producto en las tarjetas. Nuevo caso Contacto cubre foto full-bleed, carga, capa de contraste, alineación y acción encima de la onda SVG en ocho combinaciones ES/EN320/390/768/1440. No ejecuta envíos válidos a Resend ni compras. Capturas contact-background-1440.png y390 en tmp/cta_2026-12-09.

Hero115: npm run test:hero:autoplay. Tres casos navegador con reloj controlado solo para timeouts10000ms: ciclo/pausa, reinicio manual e interacción/visibilidad, movimiento reducido. No modifica reloj de React ni animaciones. El setup retira consentimiento y mueve cursor fuera del hero para no activar involuntariamente pausa por hover. Comprobación real adicional tmp/hero-autoplay-real.cjs registró10002ms y controles sin solaparse a320/390/1440. Regresión manual: node --test --test-name-pattern=HERO-06 tests/hero/hero-carousel.test.cjs; su setup ahora retira el banner de cookies que bloqueaba controles móviles.

Corrección116: node --test --test-concurrency=1 tests/hero/hero-autoplay.test.cjs tests/site/contact-channels-browser.test.cjs tests/site/footer-alignment.test.cjs. Hero arranca solo sin reproducción, sin pausa por hover; movimiento reducido también inicia. Foco de teclado (focus-visible) y pestaña oculta suspenden; click real en flecha no bloquea temporizador. Footer comprueba baseline legal y centrado vertical general, apertura funcional de cookies. Contacto valida destinos CMS/aria/foco/responsive sin llamadas ni mensajes. Capturas tmp/contact-refined. Definición115 de pausa/reproducción queda sustituida.

Home117: npm run test:home:reveal; dos casos de aparición con opacidades de primer/cuarto producto distintas durante el escalonado,4+3,filtro preservando scroll y alternativas ENmóvil/reduced/noJS. npm run test:recaptcha:loader: dos casos unitarios de precarga concurrente, tokens frescos y error/reintento. Comprobación SDKreal sin POST formulario: tmp/check-warm-recaptcha.cjs (usa clave pública insertada por la app, no imprime token/clave). No valida backend ni envía correo. Antiguo contact-local.test.cjs describe un entorno SIN configurar: no ejecutarlo contra claves reales esperando503.

reCAPTCHA118: npm run test:recaptcha:presence. Cuatro pruebas de loader y presencia pública; SDK de Google simulado en navegador, cinco rutas con foco y navegación SPA/reintento. Comprobación real de solo carga y badge: tmp/check-public-recaptcha.cjs; no genera ni envía formularios. RecaptchaPresence no agrega validación en servidor a Newsletter o Checkout, ni modifica /admin. La validación backend existente se mantiene en Contacto.

Aparición119: npm run test:home:reveal ahora comprueba también repetición al volver desde el footer y opacidad intermedia real en móvil con prefers-reduced-motion:reduce. En ese modo se conserva fundido sin traslación; keep-motion evita transition-duration0.01ms de la capa base. Se mantienen dos casos,4+3 y no salto de filtros, sinJS visible. Captura de fase intermedia tmp/product-reveal-visible/sequence-desktop.png.

Historia121: npm run test:story:reveal. Dos casos navegador de secuencia/repetición en Nosotros y Home, cuatro casos de contenido CMS y dos regresiones de aparición de productos. En móvil se comprueba entrada individual de cada bloque al desplazarse; en escritorio los dos bloques entran juntos con retraso. CSS compartido data-story-reveal, misma alternativa de fundido bajo movimiento reducido. Capturas tmp/story-reveal.

Donde comprar129: node --test --test-concurrency=1 tests/site/stores.test.cjs tests/site/retailer-assortment-browser.test.cjs tests/site/retailer-filter.test.cjs tests/site/store-products-browser.test.cjs (Node24). Requiere frontend127.0.0.1:3000 y Strapi sandbox18338 con3locales de prueba, Key Food y Seed to Table. Solo lectura: no crea locales ni cambia surtidos. Cubre conteo deduplicado realCMS, tarjetas/logos, apertura y cierre del surtido, enlaces a fichas ES/EN, teclado/viewport y filtros combinados;4anchos320/390/768/1440. Capturas en tmp/stores-retailer-first. Maps permanece sujeto al consentimiento externo; estas pruebas no prueban el proveedor Google en vivo.

Fixture local actualizada Seed to Table (10dic):4locales en total,3Key Food y1Seed ficticio en Naples. Seed tiene3productos y comingSoon=false solo en sandbox. Las pruebas de directorio usan esta fixture; para carga idempotente ver tmp/backend/seed-to-table-demo.cjs con guardas de base/fecha. node --test tests/site/seed-retailer-browser.test.cjs verifica4configuraciones ES/EN390/1440, surtido, filtros y no indicaciones a locales ficticios. La situacion comercial real de Seed no se confirma con estos datos.

Heroes interiores132: node --test tests/hero/interior-images.test.cjs. Local3000 y CMS con fotos publicadas de Tienda mini-empanada-pollo, Nosotros mini-arepa-queso, Contacto mini-empanada-carne.12vistas ES/EN390/1440, carga real y rutas diferentes, titulos/sin desbordes; inicio conserva3fotos wide originales. Capturas tmp/interior-hero-images. Solo lectura en esta prueba; datos configurados mediante actualizacion guardada local de contenido.

Autenticador133: node --test --test-concurrency=1 tests/admin/authenticator-code.test.cjs tests/admin/setup-key.test.cjs. Frontend3000; solicitudes /api/staff interceptadas con identidad sintetica, sin tocar MFA real.6configuraciones ES/EN320/390/1440: escritura, pegado/autofill, correccion individual, codigo incompleto, cero inicial, respaldo, error/reintento y payload completo; generacion/copia de clave tambien comprueba6casillas. Capturas tmp/admin-otp-boxes.


Payment Element (14 diciembre2026): npm run test:stripe:elements con frontend127.0.0.1:3000. Chrome real headless, APIs/SDK modelados, sin tarjetas reales: ES/EN390/1440, total de sesion, Appearance, reintento de carga, rechazo/offline, doble submit bloqueado, cancelar bloqueado mientras confirma, navegacion, recuperacion/cancelacion, mascara y copy. Backend tests/integration/stripe-checkout.test.cjs requiere DB aislada artisano_stripe_elements_test y modelo HTTP postman/simulations/stripe.sim.yaml4360 (STRIPE_API_BASE=http://127.0.0.1:4360/);14casos incluyendo concurrencia/webhooks firmados y compatibilidad embedded/hosted. La suite de navegador antigua test:stripe requiere backend/modelo configurado aparte y no equivale a sandbox real. Las suites opt-in multisbrowser y sandbox extendido recibieron selectores Elements; no se ejecutaron completas en esta migracion.


Hero con video (14dic2026): npm run test:hero incluye carrusel, rotacion automatica10s y hero-video.test.cjs. Video local real1024x576/24fps/5.04s sin audio; prueba reproduccionmuted/loop/inline, pausa en slideinactivo/fuera de pantalla y reanudacion ES/EN390/1440. Autoplay tambien con movimiento reducido conforme a solicitud expresa; fallo de MP4 conserva poster/navegacion. Capturas tmp/hero-video. No usa ni consume Google Maps. Regresion carrusel actualizada a poster del video y selector inert limitado a paneles porque video decorativo tambien tiene aria-hidden.

Archivo de pedidos (15 diciembre2026): npm run test:admin:archive. Chrome headless, frontend local3000; ES/EN escritorio/movil, API modelada para perdida de respuesta/conflicto/sololectura y paginacion. Backend test:admin:archive exige DATABASE_NAME=artisano_web_admin_test y configuracion aislada; ARCHIVE-06 usa UI local y peticiones reales al Strapi de pruebas mediante adaptador de transporte, sin tocar credenciales/pedidos del propietario. Contrato backend docs/api/order-archive-contract.md.

Donde comprar186: node --test tests/site/store-product-filter-cards.test.cjs. Requiere web3000 y Strapi18338; solo lectura, toma cadenas/productos/locales del CMS actual. ES/EN320/390/1440: tarjetas filtran, Enter/Espacio, seleccion/desmarcado sincronizados con select, busqueda combinada, no navegacion ni salto de scroll. Sustituye la expectativa129 de enlaces a fichas desde los surtidos. Conserva enlace inverso ficha->locales filtrados. No prueba Google Maps en vivo.

Diseno correos188: npm run test:admin:email-design; interfaz ES/EN1440/390 con API modelada. Backend npm run test:email-design verifica escape, enlaces, contraste y responsive del HTML. Integracion de pedidos/contacto requiere bases aisladas *_test y Postman postman/simulations/email-design.sim.yaml; contratos docs/api/email-design.md. HTML entregado y capturas independientes en tmp/email-design-*. No envia correos reales ni prueba Gmail/Outlook.
