# VIAL · Aplicación RTF6

Base de datos y aplicación web para registrar siniestros viales de Caldas, Antioquia. Proyecto de aula de Bases de Datos I (entrega RTF6).

- **Backend:** API con 220 pruebas (unitarias e integración contra PostgreSQL).
- **Frontend:** aplicación web con 29 pruebas de extremo a extremo (Playwright). Ver `frontend/README.md` para el diseño y las rutas.
- **Datos de demostración:** de los 19.717 siniestros de la base, 13.717 son reales y 6.000 son simulados. Ver [Datos y licencias](#datos-y-licencias).

## Stack y arquitectura

TypeScript · Node 22 · Fastify 5 · Prisma 7.10 (adaptador `pg`) · PostgreSQL 18 · Zod · Vitest.

- **La base de datos es la fuente de verdad.** Las restricciones (CHECK, UNIQUE, FK, índice único parcial) viven en el
  DDL de las entregas anteriores y **no se modificó nada del modelo** (ver `evidencias/`). `prisma/schema.prisma` es solo
  el mapa del cliente; no se usa `prisma migrate`.
- **Tres líneas de defensa:** la interfaz previene (listas cerradas), la API valida (Zod + dominio) y la base garantiza
  (restricciones). Si la base rechaza algo, `shared/errors/traductor-bd.ts` lo convierte en el mismo mensaje de VIAL.
- **DDD ligero + SOLID.** Cada módulo tiene `domain / application / infrastructure / interface`. El dominio no conoce
  Prisma ni HTTP; la aplicación define puertos (interfaces) y la infraestructura los implementa. `src/contenedor.ts`
  es la única raíz de composición.

```
backend/src
├── main.ts · app.ts · contenedor.ts
├── config/env.ts
├── shared/
│   ├── errors/    catalogo.ts (códigos y mensajes) · traductor-bd.ts · validacion.ts · manejador.ts (RFC 9457)
│   ├── auth/      roles · clave (scrypt) · usuarios-demo · autorizacion (permitir)
│   ├── domain/    valores.ts (catálogos RN03) · fecha.ts (reloj, zona America/Bogota)
│   └── db/        prisma.ts
└── modules/
    ├── siniestros/      agregado Siniestro: RN05, RN06, RN07, RN08, RN09, RN10 (reglas entre filas)
    ├── intervenciones/  RN11, RN12
    ├── catalogos/       barrios, vías, agentes, factores; borrado protegido por FK
    ├── analitica/       vías críticas (RN13) y estadísticas públicas
    └── auth/            inicio de sesión de demostración
```

## Puesta en marcha

**Requisitos:** Node 22.12 o superior (`nvm use` lee el `.nvmrc`), PostgreSQL 18 y, para las pruebas E2E, un navegador de Playwright.

### 1. Backend

```bash
nvm use
cd backend && npm install
cp .env.example .env              # ajuste USUARIO en DATABASE_URL y cambie JWT_SECRET (mínimo 32 caracteres)
```

### 2. Base de datos

El modelo está en `evidencias/esquema-DESPUES.sql` (9 tablas, sin datos). Hay dos formas de tener la base:

**A. Con los datos del proyecto (19.717 siniestros).** El volcado `VIAL-BasePoblada-FINAL.sql` (unos 4 MB) no está en el
código: se descarga de la sección [Releases](https://github.com/jalbits/vial/releases) de este repositorio (licencia CC BY-SA 4.0).
Restáurelo así:

```bash
createdb vial_rtf6 && psql -d vial_rtf6 -f /ruta/a/VIAL-BasePoblada-FINAL.sql
```

**B. Solo el modelo, sin datos.** La API arranca y sirve las estadísticas públicas, pero no se pueden registrar
siniestros: faltan los catálogos de agentes y factores (hipótesis) del IPAT, que la API solo permite leer.

```bash
createdb vial_rtf6 && psql -d vial_rtf6 -f ../evidencias/esquema-DESPUES.sql
```

### 3. Arranque

```bash
npm run db:generate               # genera el cliente de Prisma (src/generated, no se versiona)
npm run dev                       # API en http://localhost:3001  (GET /salud)

# en otra terminal
cd ../frontend && npm install
cp .env.example .env.local        # BACKEND_URL apunta a la API
npm run dev                       # web en http://localhost:3000
```

### Pruebas

Las pruebas **necesitan el volcado completo** (opción A, descárguelo de Releases): comprueban cifras concretas de esos datos. Indique su ruta con
`DUMP_BASE`; cada corrida recrea una base propia llamada `<base>_test`, nunca toca la de desarrollo.

```bash
cd backend
DUMP_BASE=/ruta/a/VIAL-BasePoblada-FINAL.sql npm test       # 220 pruebas
npm run esquema:comparar                                     # prueba que el esquema == línea base (evidencias/)
npm run errores                                              # catálogo de errores en Markdown

cd ../frontend && npx playwright install chromium
DUMP_BASE=/ruta/a/VIAL-BasePoblada-FINAL.sql npm run e2e     # 29 pruebas; levanta su propia API (3101) y web (3100)
```

Variables opcionales: `PSQL` (ruta de `psql`, por defecto el de Homebrew `postgresql@18` o el del `PATH`) y `PGBIN`
(carpeta de `pg_dump` para `esquema:comparar`).

## Usuarios de demostración (clave de todos: `Vial2026!`)

Son solo para probar en local: viven en el código y **no deben usarse en ningún despliegue**.

| Usuario | Rol (entrega 6) | Puede |
|---|---|---|
| `auxiliar` | `rol_auxiliar` | Registrar siniestros y actualizar estado de heridos. No borra |
| `analista` | `rol_analista` | Consultar todo y vías críticas |
| `secretario` | `rol_secretario` | Consultar siniestros (sin personas) y gestionar intervenciones |
| `auditor` | `rol_auditor` | Solo lectura |
| `admin` | `rol_admin` | Todo el CRUD de datos; único que elimina |
| (sin sesión) | `rol_ciudadania` | Solo `GET /estadisticas/publicas` |

## Endpoints

| Método y ruta | Roles | Regla(s) |
|---|---|---|
| `POST /auth/login` · `GET /auth/yo` | — / todos | |
| `POST /siniestros` | admin, auxiliar | RN01–RN11 (CREATE, una transacción) |
| `GET /siniestros` (filtros, paginación) · `GET /siniestros/:radicado` | lectura (el detalle excluye secretario) | READ |
| `PATCH /siniestros/:radicado/personas/:id/estado` | admin, auxiliar | RN06, RN07 (UPDATE) |
| `DELETE /siniestros/:radicado/hipotesis/:codigo` · `DELETE /siniestros/:radicado` | admin | RN10 · integridad referencial (DELETE) |
| `GET /catalogos/{barrios,vias,agentes,factores}` | lectura | |
| `POST /catalogos/{barrios,vias}` · `DELETE /catalogos/{barrios,vias}/:id` | admin | RN04, RN11 · FK protegida |
| `POST/GET/PATCH /intervenciones` · `DELETE /intervenciones/:id` | secretario+admin · lectura · admin | RN11, RN12 |
| `GET /analitica/vias-criticas?umbral=50&limite=20` | admin, analista, secretario, auditor | RN13 |
| `GET /estadisticas/publicas?anio=` | público | |

Los errores siguen RFC 9457 (`application/problem+json`) con un `code` estable (`VIAL-RN07-01`) y la lista `errors[]`
por campo. Ejemplo:

```json
{ "type": "urn:vial:error:VIAL-RN07-01", "title": "Fallecimiento fuera de los 30 días", "status": 422,
  "detail": "Una persona fallecida debe indicar los días hasta el fallecimiento, entre 0 y 30. …",
  "code": "VIAL-RN07-01", "errors": [{ "campo": "diasHastaFallecimiento", "codigo": "VIAL-RN07-01", "mensaje": "…" }] }
```

## Decisiones y límites (para documentar en el informe)

- **Sin cambios al modelo.** Los usuarios de demostración viven en el código (hash scrypt), no en una tabla; las
  estadísticas públicas usan la misma consulta de la vista `vista_estadisticas_publicas` sin crear la vista.
- **RN06 y RN10 no tienen restricción en la base** (el DDL las verifica con consultas). Las hace cumplir el agregado
  `Siniestro` dentro de la transacción. Quien escriba directo en la base puede violarlas.
- **Nivel 1 de roles:** la app aplica los permisos. Como la conexión usa el dueño de las tablas, el RLS de la entrega 6
  no se ejercita desde la app (el nivel 2, `SET LOCAL ROLE`, queda como trabajo futuro).
- **`db pull` mapea mal el índice único parcial** (`uq_un_conductor_por_vehiculo`) como `@unique` simple y vuelve 1 a 1
  la relación vehículo–persona. Se corrigió a mano en `schema.prisma` (comentado en el archivo).
- **Prisma 7.10.1 (estable).** En npm, `latest` ya apunta a la 8.0.0-rc.34 (candidata): no se usó.
- **Los registros HISTORICO** (migrados de la hoja de cálculo) no se modifican ni se eliminan desde la app (VIAL-HIST-01),
  en línea con el RLS de la entrega 6.

## Datos y licencias

- **Datos reales (13.717 siniestros, 2003 a noviembre de 2024):** conjunto «Accidentalidad en Caldas a 2024», publicado por la
  Alcaldía de Caldas en [datos.gov.co](https://www.datos.gov.co/d/xzve-t2bi) bajo licencia
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Son los registros con origen `HISTORICO`.
- **Datos simulados (6.000 siniestros, fechados de 2024 a 2026):** con origen `IPAT`. También son simuladas las personas,
  los vehículos y las hipótesis, porque la fuente solo trae nueve columnas por siniestro. Sirven para probar el diseño; **no
  describen la seguridad vial real de Caldas.**
- **El volcado completo** (`VIAL-BasePoblada-FINAL.sql`, reales y simulados) se publica en [Releases](https://github.com/jalbits/vial/releases)
  con la misma licencia, CC BY-SA 4.0, y la atribución a la Alcaldía de Caldas. Quien lo reutilice debe conservar ambas.
- **Código:** [MIT](LICENSE).
