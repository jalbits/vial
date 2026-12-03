import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as V from '../../src/shared/domain/valores.js';
import { RESTRICCIONES_MAPEADAS } from '../../src/shared/errors/traductor-bd.js';
import { crearEntorno, type Entorno } from '../ayudas.js';

let env: Entorno;
beforeAll(async () => { env = await crearEntorno(); });
afterAll(async () => { await env.cerrar(); });

describe('el backend conoce todo el modelo', () => {
  it('toda restricción de la base (CHECK, FK, UNIQUE, PK e índice único) tiene mensaje en el traductor', async () => {
    const filas = await env.prisma.$queryRawUnsafe<{ nombre: string }[]>(`
      SELECT conname AS nombre FROM pg_constraint WHERE connamespace = 'public'::regnamespace AND contype IN ('c','f','u','p')
      UNION SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexdef LIKE '%UNIQUE%'`);
    const faltan = filas.map((f) => f.nombre).filter((n) => !RESTRICCIONES_MAPEADAS.includes(n));
    expect(faltan, `restricciones sin mensaje: ${faltan.join(', ')}`).toEqual([]);
    expect(filas.length).toBeGreaterThanOrEqual(46);
  });

  it('el traductor no tiene restricciones que ya no existan en la base', async () => {
    const filas = await env.prisma.$queryRawUnsafe<{ nombre: string }[]>(`
      SELECT conname AS nombre FROM pg_constraint WHERE connamespace = 'public'::regnamespace
      UNION SELECT indexname FROM pg_indexes WHERE schemaname = 'public'`);
    const reales = new Set(filas.map((f) => f.nombre));
    expect(RESTRICCIONES_MAPEADAS.filter((n) => !reales.has(n))).toEqual([]);
  });

  const catalogos: [string, string, readonly string[]][] = [
    ['siniestro_clase_check', 'siniestro', V.CLASES_SINIESTRO],
    ['siniestro_gravedad_check', 'siniestro', V.GRAVEDADES],
    ['siniestro_diseno_check', 'siniestro', V.DISENOS],
    ['siniestro_origen_registro_check', 'siniestro', V.ORIGENES],
    ['vehiculo_clase_vehiculo_check', 'vehiculo', V.CLASES_VEHICULO],
    ['vehiculo_servicio_check', 'vehiculo', V.SERVICIOS],
    ['persona_rol_check', 'persona', V.ROLES_PERSONA],
    ['persona_sexo_check', 'persona', V.SEXOS],
    ['persona_estado_check', 'persona', V.ESTADOS_PERSONA],
    ['via_tipo_via_check', 'via', V.TIPOS_VIA],
    ['agente_entidad_check', 'agente', V.ENTIDADES_AGENTE],
    ['historial_intervencion_tipo_check', 'historial_intervencion', V.TIPOS_INTERVENCION],
  ];
  it.each(catalogos)('RN03: los valores de %s coinciden con el CHECK de la base', async (nombre, tabla, valores) => {
    const [fila] = await env.prisma.$queryRawUnsafe<{ def: string }[]>(
      `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = '${nombre}' AND conrelid = '${tabla}'::regclass`);
    const enBase = [...fila!.def.matchAll(/'((?:[^']|'')*)'::character varying/g)].map((m) => m[1]!.replaceAll("''", "'"));
    expect([...enBase].sort()).toEqual([...valores].sort());
  });
});
