# Instagram en el inicio

En el panel web, abre **Instagram** desde el menu de Comunicacion. Tambien esta disponible en **Contenido de la web → Inicio · Instagram**.

1. Agrega un elemento por publicación o reel.
2. Escribe un nombre de referencia opcional y pega su enlace desde «Compartir» o el código completo desde «Insertar» en Instagram. La vista previa aparece automaticamente a la derecha, o debajo en movil, al pegar un enlace o codigo valido. Se aceptan `https://www.instagram.com/p/CODIGO/` y `https://www.instagram.com/reel/CODIGO/`.
3. Usa **Subir publicación** y **Bajar publicación** para ordenar los elementos.
4. Guarda el borrador y publica la versión guardada. Mantén español e inglés por separado.

No se suben fotos ni se copian imágenes de Instagram al servidor. Los campos antiguos de imagen siguen almacenados por compatibilidad, pero no se muestran ni se usan para esta sección. Los enlaces existentes sirven como publicaciones iniciales.

La web carga `https://www.instagram.com/embed.js` una sola vez, después de aceptar servicios externos y al acercarse la sección al viewport. El script oficial procesa los enlaces y muestra cada publicación con el diseño de Instagram. No se solicitan contraseñas, claves API ni tokens de la cuenta.

Cada publicación debe ser pública, estar disponible y permitir inserciones. Un enlace de perfil o una historia no sustituye al enlace de una publicación. Del código pegado solo se extrae el enlace de una única publicación; el HTML y los scripts se descartan. Los enlaces externos y URLs con credenciales no se incrustan. La lista no incorpora publicaciones nuevas automáticamente: se agregan sus enlaces en el panel.

Sin consentimiento, el visitante puede abrir las publicaciones directamente. Ante un bloqueo, error o demora de Instagram se muestra un enlace directo y una opción de reintento. No se sustituyen por fotografías locales. Al retirar el consentimiento, se recarga la página para detener el contenido externo ya cargado.

Referencia oficial: [Instagram oEmbed y Embed JS](https://developers.facebook.com/documentation/instagram-platform/oembed).

## Validación y límite observado

Las pruebas en Chrome ejercitan el panel y la web reales de Next, con el script y los iframes externos reemplazados por un modelo HTTP controlado. Cubren ausencia de peticiones sin consentimiento, deduplicación del script, carga, bloqueo, espera agotada, reintento y revocación, además de español/inglés y tamaños de pantalla.

En la comprobación directa del 19 de diciembre de 2026, Instagram entregó el script y los documentos de los enlaces iniciales con HTTP 200, pero su código interno falló (`Got unexpected null or undefined`) y no comunicó la altura de los iframes. La web termina mostrando el enlace y el reintento. La publicación real de las fotos no se considera verificada hasta comprobar que esas publicaciones permiten inserciones y cargan correctamente desde Instagram. Un HTTP 200 por sí solo no confirma que el contenido sea visible.


### Diagnóstico posterior de los enlaces iniciales

Al reproducir la inserción en una página HTML independiente de Next y leer el contenido público del iframe, Instagram informa que el enlace a la foto o video puede estar roto o que la publicación pudo retirarse. La misma respuesta aparece en los tres primeros enlaces configurados al probarlos desde ARTISANO. No se atribuye el fallo al CSS ni se afirma que las publicaciones se hayan eliminado: también debe confirmarse su disponibilidad y permiso para incrustarlas. Se solicitó un enlace público actual copiado desde «Compartir» para validar la visualización real. No se sustituyeron enlaces ni imágenes sin una referencia válida. Evidencia local: tmp/instagram-root-cause.json.


El 20 de diciembre se probó el enlace actual proporcionado por el usuario, `https://www.instagram.com/p/DhF4R-oRo1q/`, sin sus parámetros de seguimiento. La inserción oficial en HTML independiente produjo el mismo mensaje de contenido posiblemente retirado o enlace no disponible, tanto en desktop como en móvil, con cero imágenes cargadas. Esto no demuestra que el enlace sea incorrecto ni que el contenido se haya eliminado: falta confirmar que la cuenta sea pública y tenga permitidas las inserciones. Se solicitó esa confirmación, en vez de pedir otro enlace. No se sustituyó contenido del CMS por una inserción que no pudo verificarse. Evidencia: tmp/instagram-new-post-results.json.


### Control público que sí carga

El 21 de diciembre se probó el código compartido por el usuario para `https://www.instagram.com/p/CKm91d2JxXd/`, de `@favio.flores.dev`. La estructura de inserción con pie de publicación y la estructura mínima cargaron imágenes reales y un iframe con altura positiva, sin errores. También se probó el componente InstagramPosts de la aplicación, sin sustituciones de Instagram, en Chrome de 1440 y 390 px: imagen real visible, cuenta correcta y sin desbordamiento horizontal.

Este control confirma que la integración del frontend puede mostrar publicaciones disponibles. No confirma que los enlaces de ARTISANO permitan incrustarse. La publicación personal se usó solo en la prueba local y no se publicó en el home ni se modificaron los registros del CMS. Evidencia: tmp/instagram-supplied-results.json y tmp/instagram-real-component/results.json; capturas verified-1440.png y verified-390.png en la misma carpeta.

El formulario acepta hasta 30.000 caracteres de código. Guarda solo el permalink normalizado, sin HTML, scripts ni seguimiento. La vista previa requiere consentimiento y se actualiza automaticamente al editar. Pruebas del panel en ES/EN y390/1440: vista previa, consentimiento, scripts inertes, enlace guardado, orden y publicación.

Tarjetas: las publicaciones cargadas muestran el embed sin una franja adicional de enlace. El enlace externo propio solo aparece sin consentimiento o ante errores, como alternativa. El contenido y los controles dentro del iframe son de Instagram. Borde redondeado y sombra sutil; respeta movimiento reducido. El post personal usado para verificar la integracion fue retirado del CMS ES/EN; se usa la publicacion ARTISANO DgiP6FwxYjy.

El home muestra todas las publicaciones validas del listado, segun el orden elegido en el panel. No se limita a tres; los enlaces repetidos se muestran una sola vez.

En movil (hasta760px) las publicaciones se muestran en un carrusel de una tarjeta por vista, con contador y flechas accesibles; tambien admite desplazamiento horizontal y teclado. Los botones mantienen la posicion vertical. En escritorio se conserva la grilla. La carga del iframe no agrega un bloque invisible por encima del indicador. Verificado ES/EN320/390, teclado, limites, ausencia de desbordamiento; comprobacion con Instagram real EN390 y ES1440.

En el acceso directo Instagram, cada tarjeta empieza por **Pega aqui el embed o enlace de Instagram**. El nombre de referencia es opcional y esta debajo de la vista previa. Titulo, texto y enlace general de la seccion quedan en un desplegable; **Agregar publicacion** crea otra tarjeta. El selector de otras secciones solo aparece al entrar desde Contenido de la web.

Cada elemento muestra sus campos a la izquierda y una vista previa automatica a la derecha (debajo en movil). No hay boton de apertura ni de cierre. La carga espera600ms tras detectar un permalink distinto para evitar peticiones mientras se escribe. Un enlace invalido retira la vista previa anterior. El consentimiento se gestiona una sola vez para todo el editor; no se ejecuta HTML pegado ni se modifican el guardado/publicacion.

El formulario usa controles compactos: campo de pegado de tres lineas, ayuda breve y vista previa reducida al65% solo dentro del admin (panel de hasta250px). El embed publico del home mantiene su tamano. Los botones conservan44px en dispositivos tactiles.
