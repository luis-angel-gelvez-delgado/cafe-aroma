# Café Aroma – Pedidos de mostrador (v3, Java 8)

CAJA toma, cobra, cancela y entrega pedidos; COCINA los toma y los marca listos.
Caja entrega llamando al cliente por su nombre (no hay pantalla para el cliente).

## Stack
- Java 8, Spring Boot 2.7.18 (`javax.*`), Spring Security 5
- Spring Data JPA + MySQL 8.4 (Docker Compose); esquema en `schema.sql` y menú en `data.sql`
- Thymeleaf + JS sin frameworks (`static/js`) para las páginas; API REST en `/api`
- Tests: JUnit 5, Spring Boot Test, MockMvc, spring-security-test; H2 en modo MySQL (perfil `test`)

## Comandos
- Levantar: `docker compose up -d --build`
- Logs: `docker compose logs -f app`
- Apagar: `docker compose down` (`-v` borra los datos)
- Tests: `mvn test` · un test: `mvn test -Dtest=NombreTest`

## Estructura
`com.cafearoma.pedidos`: `model/` · `repository/` · `service/` · `dto/` · `web/` · `security/`
- Reglas de negocio solo en `service/` y `model/`; los controllers solo delegan.
- Estados: enum `OrderStatus`, transiciones solo vía `canTransitionTo`.
  Recibido → En preparación → Listo para recoger → Entregado; Cancelado solo desde Recibido y sin pagar.
- Cocina solo ve pedidos pagados.
- Errores de la API: `web/ApiExceptionHandler` devuelve `ErrorResponse` (status + message).
- Seguridad: form login, usuarios en memoria (caja, cocina) con BCrypt, contraseñas desde `.env`.
  El menú ☰ muestra solo las secciones del rol, pero el servidor valida cada ruta.
- Las páginas de caja y cocina se refrescan solas consultando la API (`live-board.js`).

## Reglas para el agente
- Un cambio pequeño por vez y un commit por cambio, con mensaje en español.
- Solo Java 8: nada de `var`, records, `List.of`, text blocks ni switch con flechas.
- `javax.*`, nunca `jakarta.*`.
- El precio y el total los calcula siempre el backend; el frontend solo muestra.
- Las peticiones POST/PATCH desde JS envían el token CSRF (ver `common.js`).
- No inventar clases ni métodos: si falta contexto, leer el archivo o preguntar.
- Cada cambio de comportamiento lleva su test; `mvn test` en verde antes de dar algo por terminado.
- Nunca contraseñas reales en el código ni en `application.properties`.
- Textos de la interfaz en español y pensados para usarse rápido en mostrador.
