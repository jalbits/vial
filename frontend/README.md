# VIAL · Frontend (Next.js 16)

Interfaz de VIAL. Consume **solo la API** del backend (`../backend`): no habla con la base de datos.

## Diseño

**Concepto: señalización vial colombiana.** Neutros de asfalto y concreto; el color pertenece al **rol** y solo tiñe el
espacio de trabajo de quien entró (placa, pestaña activa, botón principal). Así cada rol "se siente" en un lugar distinto
sin cambiar la estructura de la aplicación.

| Rol | Placa (señal real) | Entra a | Ve |
|---|---|---|---|
| Auxiliar de registro | Amarillo (preventiva) | Siniestros | Siniestros, Registrar |
| Analista de seguridad vial | Azul (informativa) | Vías críticas | Vías críticas, Siniestros, Intervenciones |
| Secretario(a) de Movilidad | Verde (destino) | Intervenciones | Intervenciones, Vías críticas, Siniestros (sin personas) |
| Auditor | Pizarra (reglamentaria) | Siniestros | Siniestros, Intervenciones, Vías críticas, en solo lectura |
| Administrador | Grafito | Siniestros | Todo, más Catálogos |
| Ciudadanía | Blanca | `/publico` | Cifras agregadas, sin iniciar sesión |

- **Tipografía:** Barlow (familia de la señalética de carretera): normal para texto y condensada para títulos, placas y cifras.
- **Momento memorable:** la entrada (elegir placa) y el asistente de registro, cuyo avance es la **línea central de la
  calzada**: discontinua donde falta recorrer y continua donde ya se pasó.
- **Tokens** en `src/app/globals.css` (claro y oscuro, `data-rol` cambia `--rol`). Tailwind 4 los expone como utilidades
  (`bg-rol`, `text-tinta-2`, `border-linea`).
- **Gráficos** (HTML, sin librería) según la guía dataviz: barras de 20 px con extremo redondeado de 4 px, 2 px entre
  segmentos, leyenda para 2 series, valor en la punta, tooltip por marca con teclado, vista de tabla alternativa. La
  paleta (`#2a78d6` / `#eb6834`, y sus pares oscuros) se validó con el script del plugin: CVD ΔE 24,7 / normal 33,6.
- **Redacción:** oraciones en minúscula, verbos de acción ("Registrar siniestro" → "Siniestro registrado"), errores que
  explican la regla y cómo corregirla, pantallas vacías que dicen qué hacer.

## Rutas

| Ruta | Rol | Qué hace |
|---|---|---|
| `/entrar` | todos | Elegir placa y entrar |
| `/siniestros` | todos los roles con sesión | Listado con filtros en la URL y paginación |
| `/siniestros/nuevo` | auxiliar, admin | Asistente de 5 pasos (CREATE) |
| `/siniestros/[radicado]` | auxiliar, analista, auditor, admin | Detalle; actualizar estado (UPDATE); quitar hipótesis y eliminar (DELETE, admin) |
| `/vias` | analista, secretario, auditor, admin | Vías críticas (RN13) con umbral ajustable |
| `/intervenciones` | secretario, admin; lectura analista y auditor | CRUD de intervenciones |
| `/catalogos` | admin | Barrios y vías (crear y eliminar), agentes y hipótesis (lectura) |
| `/publico` | sin sesión | Estadísticas agregadas |

## Cómo se conecta con las reglas

- **Prevención:** listas cerradas (RN03), fecha con tope (RN05), gravedad calculada en vivo (RN06), campo de días solo para
  fallecidos (RN07), peatón sin vehículo (RN08), «Conductor» deshabilitado si el vehículo ya tiene uno (RN09), vía **o** barrio
  (RN12). Mensajes con el mismo texto que el catálogo de la API.
- **Rechazo de la API:** `errors[].campo` (p. ej. `personas.0.diasHastaFallecimiento`) se asigna al campo del formulario,
  la vista salta al primer paso con error y se muestra el código (`VIAL-RN01-01`).
- **Sesión:** el token vive en una cookie `httpOnly`; `src/proxy.ts` (antes *middleware*) hace la comprobación optimista
  de ruta por rol, y la API vuelve a verificar cada operación.

## Decisiones técnicas

- **Cache Components y partialPrefetching apagados** (vienen activos en el scaffold de Next 16): VIAL es una aplicación
  autenticada con datos por usuario; no hay "cáscara estática" que cachear. El streaming se resuelve con `loading.tsx`.
- **Mutaciones con Server Actions** que devuelven el `Resultado` de la API; las lecturas son Server Components.
- **Sin librería de componentes ni de gráficos:** kit propio pequeño (`src/components/ui`), diálogo con `<dialog>` nativo.
- **Borrador del asistente** en `sessionStorage` (solo esa pestaña), para sobrevivir a una recarga accidental.

## Cómo correrlo

```bash
nvm use 22
cd backend && npm run dev              # API en :3001
cd frontend && npm install && npm run dev       # web en :3000
npm run e2e                            # 29 pruebas E2E (base y API propias, build de producción; ver el README principal)
```

Usuarios de demostración: `auxiliar`, `analista`, `secretario`, `auditor`, `admin`; clave `Vial2026!`.
`BACKEND_URL` (por defecto `http://localhost:3001`) apunta a la API.
