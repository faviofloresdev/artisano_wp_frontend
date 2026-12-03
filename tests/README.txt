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
