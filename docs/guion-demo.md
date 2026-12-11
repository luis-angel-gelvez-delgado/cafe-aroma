# Guion de la demo (10–15 min)

**Antes de empezar:** `docker compose up -d --build`, dos navegadores (o uno normal y uno de incógnito) en http://localhost:8080, PowerShell en la carpeta del proyecto y Workbench abierto con `sql/02-consultas-demo.sql`. Dejar 1 o 2 pedidos viejos en el tablero para que se vea el tiempo de espera en amarillo o rojo.

## 1. Contexto y alcance (2 min)
- Café Aroma toma pedidos en un cuaderno; el objetivo es digitalizar el mostrador.
- Alcance elegido (pista Java/Spring, "elige 2-3"): crear pedido, listar por estado y actualizar estado, más la pantalla de mostrador. Extra pequeño: registro de pago.
- Fuera de alcance: pagos en línea, inventario, "agotado hoy", domicilios.
- Flujo SDD: `requirements.md` → `design.md` → código con IA → revisión humana.

## 2. Demo funcional (7–8 min)
0. **Login por rol:** entrar con `caja` en un navegador (cae en Tomar pedido) y con `cocina` en el otro (cae en Cocina). En el PC el menú está siempre visible arriba; cocina no tiene Tomar pedido ni Pedidos (caja), y si escribe `/caja` en la URL lo devuelve a Cocina.
1. **Kiosko:** Bebidas calientes → Latte → opciones. Cada producto solo muestra sus opciones válidas (el croissant no tiene tamaños; el frappé no tiene Pequeño) y el precio se va calculando. La barra de cantidad, precio y **Agregar al pedido** queda fija abajo: no hay que hacer scroll.
2. **Crear pedido:** "Ana": Latte Grande + shot + deslactosada, y Croissant para llevar → al registrar sale el resumen con el total **$18.000** calculado por el servidor. Elegir **Cobrar después** para mostrar el flujo completo.
3. **Validación en dos capas:**
   - Entrada (`@Valid` en los DTOs): pedido sin nombre o sin productos → **400** con un mensaje claro, antes de llegar al servicio.
   - Negocio (servicio): en el croissant, "Para llevar" y "Consumir en el local" no se pueden marcar a la vez; si se envían juntos por API → **400**.
4. **Cocina no ve pedidos sin pagar:** el pedido nuevo aparece en **Pedidos (caja)** como Recibido con pago Pendiente, y **Cocina** sigue vacía. Por API, intentar tomarlo → **400**.
   `curl.exe -i -u cocina:CLAVE_COCINA -X PATCH http://localhost:8080/api/orders/1/take`
5. **Cancelar con confirmación:** en otro pedido sin pagar, tocar Cancelar → sale una ventana con número, cliente y total; el botón seleccionado es **"No, volver"**, así que un Enter por error no cancela.
6. **Caja cobra:** al cobrar desaparece Cancelar (un pedido pagado no se cancela) y, sin recargar, el pedido aparece en **Cocina** en "Por preparar". Mostrar el botón **↻ Actualizar** para no esperar el refresco automático.
7. **Cocina:**
   - Cada tarjeta muestra **⏱ minutos de espera** en verde, amarillo o rojo. Los calcula el servidor, no el reloj del PC de cocina.
   - Tomar → En preparación; Listo → Listo para recoger. Abajo sale **"Deshacer"** por 8 segundos: tocarlo y mostrar que vuelve a En preparación. Si caja ya lo entregó, el servidor no deja deshacer.
   - Por API, intentar cancelar ese pedido → **409** con mensaje.
     `curl.exe -i -u caja:CLAVE_CAJA -X PATCH http://localhost:8080/api/orders/1/cancel`
   - Si cocina intenta cobrar por API → **403** (su rol no tiene permiso).
8. **Caja entrega:** el pedido pasa a Entregado y aparece en **Historial**. Usar los filtros **Entregados / Cancelados**, buscar por cliente y abrir **Ver detalle**.

## 3. Mejoras de UX basadas en las heurísticas de Nielsen (1–2 min)
| Mejora | Heurística |
|---|---|
| Tiempo de espera con colores en cocina | 1. Visibilidad del estado del sistema |
| Botón ↻ Actualizar | 1. Visibilidad del estado del sistema |
| Deshacer «Listo» | 3. Control y libertad del usuario |
| Menú visible en el PC de caja | 4. Consistencia y estándares / menos clics |
| Confirmación propia al cancelar, con "Volver" por defecto | 5. Prevención de errores |
| Filtros y búsqueda en Historial | 7. Flexibilidad y eficiencia de uso |
| Agregar al pedido siempre visible | 7. Flexibilidad y eficiencia de uso |

## 4. SQL (1–2 min)
- Mostrar el diagrama ER de `design.md` y por qué `order_item.price` congela el precio cobrado.
- Ejecutar en Workbench: pedidos activos por estado, resumen del día y la comprobación del total (0 filas).

## 5. Uso crítico de la IA (2–3 min)
- Mostrar `docs/uso-critico-ia.md`: qué propuso la IA, qué revisé, qué cambié y cómo lo verifiqué.
- Mostrar `CLAUDE.md`: el contexto y las reglas que le doy al agente (Java 8, un commit por cambio, tests en verde, no inventar clases).
- Las pruebas automáticas (unitarias, de seguridad e integración) se ejecutaron y pasaron en mi equipo.

## 6. Reflexión (2 min)
- Qué aprendí del flujo SDD y de revisar código generado.
- Siguientes pasos posibles: usuarios en base de datos, pantalla "Listo para recoger" para TV, resumen del día en la interfaz, pasar las mejoras a la v2 (Java 21 / Spring Boot 4).

## Preguntas que me pueden hacer
- **¿Por qué el total lo calcula el servidor?** El precio de la interfaz es solo una vista previa; el que vale es el del backend, que además se congela en `order_item.price`. Así nadie puede mandar un precio inventado por la API.
- **¿Por qué `@Valid` si el servicio ya valida?** Son capas distintas: `@Valid` rechaza datos mal formados en la entrada; el servicio cuida las reglas de negocio (estados, opciones por producto, pago antes de cocina).
- **¿Cómo controlan los estados?** Enum `OrderStatus` con `canTransitionTo`. La única vuelta atrás es Deshacer «Listo», y está limitada en el modelo (`canUndoReady`).
- **¿Cómo funciona la seguridad?** Form login con usuarios en memoria y contraseñas con BCrypt desde `.env`; el servidor valida cada ruta por rol, y el menú solo oculta lo que el rol no puede usar.
- **¿Por qué el tiempo de espera viene del servidor?** El PC de cocina puede tener la hora desfasada; el servidor calcula los minutos con su propio reloj.
- **¿Qué cambiarías para producción?** Usuarios en base de datos, HTTPS, logs y métricas (Actuator), y tests de integración con MySQL real (Testcontainers) en vez de H2.
