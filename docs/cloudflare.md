# Cloudflare Workers + Turnstile

La web Next.js y el panel `/admin` se ejecutan en Cloudflare Workers mediante OpenNext. Strapi, PostgreSQL, los trabajos de correo y la generación de etiquetas continúan en un servidor Node.js con almacenamiento persistente. No se suben a Workers ni se convierten a D1. R2 es para archivos, no reemplaza PostgreSQL.

## Desarrollo y compilación

- Desarrollo habitual: `npm run dev` (sin Docker).
- Compilar para Workers: `npm run build:cloudflare`.
- Probar el resultado con Wrangler: `npm run preview:cloudflare`.
- Publicar el resultado ya compilado: `npm run deploy:cloudflare` (requiere iniciar sesión en Cloudflare).

Compilar y probar Workers en Linux/WSL o CI Linux es la ruta recomendada por OpenNext; Windows puede tener limitaciones del empaquetador. El desarrollo con Next.js sigue funcionando en Windows.

En Cloudflare, conectar este repositorio en **Workers & Pages → Create → Import repository**, elegir **Workers**, configurar `npm run build:cloudflare` como build y `npm run deploy:cloudflare` como deploy. Elegir conscientemente la rama del entorno; `develop` es desarrollo. El nombre del Worker debe coincidir con `name` y `WORKER_SELF_REFERENCE.service` de `wrangler.jsonc`. Después agregar el dominio público. No usar una exportación estática: checkout, administración y los puentes de API requieren servidor.

## Variables

Configurar en Workers tanto las variables de compilación necesarias como las de ejecución. No copiar `.env` al repositorio.

La compilación usa `scripts/build-cloudflare.cjs`: elimina del paquete los valores predeterminados que OpenNext toma de archivos `.env*`, comprueba que las claves privadas detectadas no aparezcan en otros archivos y genera un manifiesto de integridad. El comando de despliegue verifica ese manifiesto y rechaza paquetes modificados o sin comprobar. Los valores del servidor deben configurarse como variables o secretos de ejecución de Cloudflare; no hay respaldo con las claves del equipo local. No ejecutar directamente el CLI de OpenNext para omitir estas comprobaciones. Esta protección se probó con valores ficticios y con la compilación local, sin publicar el Worker.

El entorno de compilación debe usar Node.js 24 (`NODE_VERSION=24`); el repositorio incluye `.nvmrc` y `engines` para la misma versión.

| Variable | Ubicación / uso |
| --- | --- |
| `SITE_URL` | URL HTTPS pública de este entorno, sin rutas. |
| `STRAPI_URL` | Origen HTTPS del servidor Strapi, accesible desde Workers. No `localhost`, `backend` ni una IP privada. |
| `CMS_URL` | Opcional; por defecto usa `STRAPI_URL`. |
| `CONTACT_BFF_SECRET` | Secreto de Workers; debe coincidir con Strapi. |
| `PURCHASE_BFF_SECRET` | Secreto de Workers; debe coincidir con Strapi. |
| `TURNSTILE_SITE_KEY` | Clave pública del widget Turnstile, enviada al navegador. |
| `GOOGLE_MAPS_BROWSER_KEY` | Clave pública con restricciones para el dominio. Maps permanece en Google. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Clave pública Stripe; se necesita al compilar. |

En Strapi configurar el origen público de autenticación y sus orígenes de confianza/CORS para el mismo dominio de la web. Mantener las claves de Stripe, transportistas, Resend, PostgreSQL y Turnstile secretas en Strapi.

Los archivos de negocio, imágenes y vídeos no se incluyen en Git. Antes del despliegue deben estar disponibles por R2 o por el servidor de medios. Cada recurso estático de Workers tiene un límite de tamaño; mover los vídeos HD grandes a R2 y usar sus URLs en el contenido. Esta configuración no sube ni migra archivos de negocio automáticamente.

## Crear Turnstile

1. En Cloudflare abrir **Turnstile → Add widget** y crear un widget **Managed**.
2. Añadir los dominios de la web, sin protocolo ni rutas. Para desarrollo usar un widget separado que permita `localhost` y `127.0.0.1`.
3. Poner la **Site key** en `TURNSTILE_SITE_KEY` del frontend.
4. Poner la **Secret key** en `TURNSTILE_SECRET_KEY` del backend y los dominios exactos separados por comas en `TURNSTILE_ALLOWED_HOSTNAMES`.
5. Reiniciar los procesos locales o desplegar los cambios de configuración. Probar Contacto y Newsletter en ambos idiomas.

No enviar la clave secreta por chat. Las antiguas variables `RECAPTCHA_*` ya no se usan. La configuración no usa un modo de aprobación automática ni claves ficticias en los formularios de negocio. Sin claves válidas se conserva el formulario y se informa que no se pudo completar el envío.

Contacto y Newsletter generan un token nuevo al enviar y al reintentar. Strapi valida éxito, acción (`contact` o `newsletter`), dominio y vigencia de hasta cinco minutos mediante Siteverify. Los hashes de tokens mantienen la protección local frente a reutilización. Las credenciales de administrador y MFA conservan sus controles propios; cargar un widget por sí solo no protege endpoints adicionales.

Fuentes: [OpenNext, configuración de Workers](https://opennext.js.org/cloudflare/get-started), [variables de entorno](https://opennext.js.org/cloudflare/howtos/env-vars), [Turnstile Managed](https://developers.cloudflare.com/turnstile/get-started/), [validación en servidor](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).

## Verificación local (2026-12-23)

- Next.js 16.5.2 y OpenNext 1.21.2: paquete de Workers generado correctamente en una copia aislada, sin credenciales ni cambios en los procesos del usuario.
- Wrangler/workerd: web ES/EN, administración, respuesta 503 del puente sin backend y páginas 404 personalizadas comprobadas; las 404 también se comprobaron en Chrome tras hidratar la página.
- `npm run test:turnstile`: tres pruebas de SDK y formularios, incluidas navegación del formulario, acciones independientes, errores, conservación de campos y nuevos tokens al reintentar en ES/EN y móvil/escritorio. Usan un SDK simulado.
- Strapi/PostgreSQL: 17 pruebas de integración de Contacto y Newsletter contra la simulación HTTP de Siteverify/Resend. Se comprobaron persistencia, consentimiento, dominio/acción/edad, reutilización, concurrencia y reintentos. Sin envíos reales.
- TypeScript y auditoría de fuentes de ambos repositorios sin errores ni archivos sensibles nuevos.

Pendiente: claves y dominios reales de Turnstile, validación real de desafíos y publicación en la cuenta de Cloudflare. La ejecución de la colección guardada de Postman con informe local requiere iniciar sesión en ese CLI; no se inició sesión ni se publicó allí. Las pruebas de integración y navegador anteriores sí se ejecutaron.
