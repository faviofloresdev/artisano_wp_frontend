# Venta web y venta manual: pruebas completas

Ejecutar desde frontend: `npm run test:sales:complete`.

Preparación: Node 24, Chrome, Postman CLI instalado, PostgreSQL local en 127.0.0.1:15432 y dependencias de ambos proyectos instaladas. Las credenciales de PostgreSQL se leen del `.env` del backend. Detener temporalmente `npm run dev` del backend antes de compilarlo (`npm run compile`): el watcher de Strapi reconstruye `dist` y puede interferir con el servidor aislado. El frontend habitual puede permanecer abierto. Volver a iniciar el backend habitual después de las pruebas.

El runner crea una base nueva `artisano_e2e_<timestamp>_test`, una copia temporal del frontend sin `.env`, identidades aleatorias con MFA real y un catálogo aislado. Usa puertos 3100 (Next), 18339 (Strapi) y 4368 (modelo HTTP de Stripe). Los puertos deben estar disponibles. No modifica datos del negocio, no envía correos, no compra etiquetas y no usa tarjetas ni claves reales. Los helpers se detienen al finalizar. La base aislada se conserva para revisar; archivos generados, capturas, logs y resultados quedan en `tmp/complete-sales-<timestamp>`.

La web, BFF, Strapi y PostgreSQL son reales. Solo se modelan el servicio HTTP externo de Stripe y su SDK visual. El modelo existente de Postman conserva la sesión/idempotencia; el test completa esa sesión y entrega un webhook firmado. Esto verifica el procesamiento de la aplicación, no la aceptación de tarjetas, 3DS ni el envío de un webhook desde Stripe. No se interceptan ni simulan las APIs internas del sistema.

## Flujo web

1. Abrir ficha pública, añadir presentación al carrito y revisar carrito.
2. Completar checkout: dirección fuera de Florida rechazada sin crear sesión de pago.
3. Usar dirección de Florida y verificar subtotal, envío e impuesto controlados: 1200 + 500 + 84 = 1784 centavos. La tarifa y tasa son exclusivamente fixtures, no reglas de impuestos aprobadas para el negocio.
4. Verificar reserva de una unidad. Recargar: misma sesión y una sola reserva.
5. Pulsar pagar. Completar modelo externo y entregar dos webhooks simultáneos del mismo evento.
6. Verificar confirmación, carrito vacío, descuento único, cliente único y privacidad de la orden ante otro navegador.
7. Entrar al admin con contraseña y MFA; abrir el pedido web y verificar pago, importes y cliente.
8. Preparar, rechazar guía inválida, despachar y entregar. Verificar fechas, guía e historial.
9. Comprobar un solo ingreso inmutable por la venta pagada.

## Flujo manual

1. Desde admin: nueva venta y error de campo requerido antes de enviar al servidor.
2. Crear cliente, elegir canal WhatsApp, presentación y cantidad dos.
3. Calcular: sin reservar ni descontar inventario. Revisar importe de 2400 + 500 + 168 = 3068 centavos.
4. Confirmar y repetir exactamente la solicitud: misma orden, cliente único y descuento único de dos unidades.
5. Registrar pago recibido por el total: método, referencia bancaria obligatoria, nota y confirmación explícita del operador. Capturas de formulario en1440/390px. Simular que el BFF confirma el cobro pero se pierde la respuesta al navegador; reintentar con el mismo requestId y comprobar recibo/ingreso únicos, sin otro descuento de inventario.
6. Verificar creador, dirección, canal, productos, recibo e importes. Preparar, despachar y entregar con historial.
7. Abrir Ingresos y gastos, buscar la venta manual y consultar su recibo: método, referencia, canal e importe correctos, sin formulario editable. Capturas en1440/390px.
8. Entrar como lector con MFA; consultar pedido y rechazar un cambio incluso por solicitud API directa.
9. Conciliar: una venta web, una manual, tres unidades vendidas y cero reservas pendientes. Cada pedido pagado tiene un ingreso único.

Una venta manual nace en `test_confirmed`, sin ingreso. Registrar explícitamente un pago recibido la cambia a `paid` y genera el ingreso inmutable. Este registro requiere administrador, permisos completos de venta/finanzas y MFA de menos de diez minutos. No cobra a la tarjeta ni verifica una transferencia bancaria: documenta un pago que administración declara haber recibido. No admite pagos parciales, edición de recibos ni reembolsos. Correos reales, transportista, tarjetas reales y cobros recurrentes quedan fuera de esta prueba.

Backend: `npm run test:manual-payments` compila y crea otra base dedicada para seis pruebas HTTP: recibo y exportación inmutables, comandos simultáneos/repetidos, permisos e idiomas, MFA reciente, datos manipulados, pedidos bloqueados, rollback atómico y reinicio. Igual que para el runner navegador, detener antes el watcher nativo del backend y restaurarlo al terminar.

Regresiones adicionales existentes: backend `manual-sales.test.cjs` cubre última unidad concurrente, cambios de precios, expiración, rollback, permisos y reinicio; `stripe-checkout.test.cjs` cubre recuperación de respuestas y eventos; `order-fulfillment.test.cjs` cubre cambios de estado concurrentes y reintentos. Deben ejecutarse en sus propias bases aisladas, no en la base del usuario.
