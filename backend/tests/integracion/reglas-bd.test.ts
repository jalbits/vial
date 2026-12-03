import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { traducirErrorBd } from '../../src/shared/errors/traductor-bd.js';
import { crearEntorno, type Entorno } from '../ayudas.js';

/**
 * Tercera línea de defensa: las MISMAS operaciones de la batería de la entrega 8 (fase 5), pero ejecutadas
 * saltándose la API y el dominio, directamente contra la base. Cada una debe ser rechazada por la restricción
 * esperada Y el traductor debe convertirla en el mensaje correcto de VIAL. Cada violación tiene su control
 * positivo (la misma operación sin violar la regla es aceptada), para no dar por buena una prueba mal escrita.
 */

let env: Entorno;
let R1 = '', B = 0, VIA = 0, AG = 0, V1 = 0, V2 = 0;

beforeAll(async () => {
  env = await crearEntorno();
  const sql = async <T>(q: string) => (await env.prisma.$queryRawUnsafe<T[]>(q))[0]!;
  R1 = (await sql<{ v: string }>(`SELECT MIN(radicado) AS v FROM siniestro WHERE origen_registro = 'IPAT'`)).v;
  B = (await sql<{ v: number }>(`SELECT MIN(id_barrio) AS v FROM barrio`)).v;
  VIA = (await sql<{ v: number }>(`SELECT MIN(id_via) AS v FROM via`)).v;
  AG = (await sql<{ v: number }>(`SELECT MIN(id_agente) AS v FROM agente`)).v;
  V1 = (await sql<{ v: number }>(`SELECT MIN(v.id_vehiculo) AS v FROM vehiculo v JOIN persona p ON p.id_vehiculo = v.id_vehiculo AND p.rol = 'CONDUCTOR' WHERE v.radicado = '${R1}'`)).v;
  V2 = (await sql<{ v: number }>(`SELECT MIN(id_vehiculo) AS v FROM vehiculo WHERE radicado <> '${R1}'`)).v;
});
afterAll(async () => { await env.cerrar(); });

const SIN = (id: string, extra = '', cols = '') =>
  `INSERT INTO siniestro (radicado,fecha,hora,direccion,clase,gravedad,diseno,origen_registro,id_barrio,id_via,id_agente${cols})
   VALUES ('${id}', CURRENT_DATE-1, '10:00', 'CARRERA 19 # 10-1','CHOQUE','SOLO DAÑOS','TRAMO DE VIA','IPAT',{B},{VIA},{AG}${extra})`;

interface Caso { rn: string; prueba: string; sql: string; restriccion: string | 'ACEPTADO'; codigo?: string; estado?: number }
const casos: Caso[] = [
  { rn: 'RN01', prueba: 'Control: radicado nuevo', sql: SIN('TEST-0001'), restriccion: 'ACEPTADO' },
  { rn: 'RN01', prueba: 'Radicado que ya existe', sql: SIN('{R1}'), restriccion: 'siniestro_pkey', codigo: 'VIAL-RN01-01', estado: 409 },
  { rn: 'RN02', prueba: 'IPAT sin vía', sql: SIN('TEST-0002').replace('{VIA}', 'NULL'), restriccion: 'ck_registro_ipat_completo', codigo: 'VIAL-RN02-01' },
  { rn: 'RN02', prueba: 'IPAT sin barrio', sql: SIN('TEST-0003').replace('{B}', 'NULL'), restriccion: 'ck_registro_ipat_completo', codigo: 'VIAL-RN02-01' },
  { rn: 'RN02', prueba: 'IPAT sin agente', sql: SIN('TEST-0004').replace('{AG}', 'NULL'), restriccion: 'ck_registro_ipat_completo', codigo: 'VIAL-RN02-01' },
  { rn: 'RN02', prueba: 'Control: HISTORICO sin agente, barrio ni vía', sql: `INSERT INTO siniestro (radicado,fecha,gravedad,origen_registro) VALUES ('TEST-0005', CURRENT_DATE-1, 'SOLO DAÑOS', 'HISTORICO')`, restriccion: 'ACEPTADO' },
  { rn: 'RN02', prueba: 'Latitud sin longitud', sql: SIN('TEST-0006', ', 5.06, NULL', ',latitud,longitud'), restriccion: 'ck_coordenadas_completas', codigo: 'VIAL-RN02-02' },
  { rn: 'RN02', prueba: 'Control: latitud y longitud juntas', sql: SIN('TEST-0007', ', 5.06, -75.5', ',latitud,longitud'), restriccion: 'ACEPTADO' },
  { rn: 'RN03', prueba: 'Clase "CHOQUE MULTIPLE"', sql: SIN('TEST-0008').replace("'CHOQUE'", "'CHOQUE MULTIPLE'"), restriccion: 'siniestro_clase_check', codigo: 'VIAL-RN03-01' },
  { rn: 'RN03', prueba: 'Gravedad "MUERTOS"', sql: SIN('TEST-0009').replace("'SOLO DAÑOS'", "'MUERTOS'"), restriccion: 'siniestro_gravedad_check', codigo: 'VIAL-RN03-01' },
  { rn: 'RN03', prueba: 'Diseño "HELIPUERTO"', sql: SIN('TEST-0010').replace("'TRAMO DE VIA'", "'HELIPUERTO'"), restriccion: 'siniestro_diseno_check', codigo: 'VIAL-RN03-01' },
  { rn: 'RN03', prueba: 'Clase de vehículo "NAVE"', sql: `INSERT INTO vehiculo (radicado, clase_vehiculo, servicio) VALUES ('{R1}', 'NAVE', 'PARTICULAR')`, restriccion: 'vehiculo_clase_vehiculo_check', codigo: 'VIAL-RN03-01' },
  { rn: 'RN03', prueba: 'Servicio "MILITAR"', sql: `INSERT INTO vehiculo (radicado, clase_vehiculo, servicio) VALUES ('{R1}', 'AUTOMOVIL', 'MILITAR')`, restriccion: 'vehiculo_servicio_check', codigo: 'VIAL-RN03-01' },
  { rn: 'RN03', prueba: 'Control: vehículo válido', sql: `INSERT INTO vehiculo (radicado, clase_vehiculo, servicio) VALUES ('{R1}', 'AUTOMOVIL', 'PARTICULAR')`, restriccion: 'ACEPTADO' },
  { rn: 'RN03', prueba: 'Rol "CICLISTA"', sql: `INSERT INTO persona (radicado, id_vehiculo, rol, edad, sexo, estado) VALUES ('{R1}', {V1}, 'CICLISTA', 30, 'HOMBRE', 'ILESO')`, restriccion: 'persona_rol_check', codigo: 'VIAL-RN03-01' },
  { rn: 'RN03', prueba: 'Hipótesis con factor inexistente', sql: `INSERT INTO hipotesis (radicado, id_factor) VALUES ('{R1}', -1)`, restriccion: 'hipotesis_id_factor_fkey', codigo: 'VIAL-RN03-02' },
  { rn: 'RN04', prueba: 'Barrio "DESCONOCIDO"', sql: `INSERT INTO barrio (nombre) VALUES ('DESCONOCIDO')`, restriccion: 'barrio_nombre_check', codigo: 'VIAL-RN04-01' },
  { rn: 'RN04', prueba: 'Vía "ZONA DESCONOCIDA"', sql: `INSERT INTO via (nombre, tipo_via, limite_velocidad_kmh) VALUES ('ZONA DESCONOCIDA', 'URBANA', 40)`, restriccion: 'via_nombre_check', codigo: 'VIAL-RN04-01' },
  { rn: 'RN04', prueba: 'Dirección "SIN INFORMACION"', sql: SIN('TEST-0011').replace("'CARRERA 19 # 10-1'", "'SIN INFORMACION'"), restriccion: 'siniestro_direccion_check', codigo: 'VIAL-RN04-01' },
  { rn: 'RN04', prueba: 'Control: dirección vacía (NULL)', sql: SIN('TEST-0012').replace("'CARRERA 19 # 10-1'", 'NULL'), restriccion: 'ACEPTADO' },
  { rn: 'RN05', prueba: 'Fecha 2099-01-01', sql: SIN('TEST-0013').replace('CURRENT_DATE-1', "DATE '2099-01-01'"), restriccion: 'siniestro_fecha_check', codigo: 'VIAL-RN05-01' },
  { rn: 'RN05', prueba: 'Fecha de mañana', sql: SIN('TEST-0014').replace('CURRENT_DATE-1', 'CURRENT_DATE+1'), restriccion: 'siniestro_fecha_check', codigo: 'VIAL-RN05-01' },
  { rn: 'RN05', prueba: 'Control (límite): fecha de hoy', sql: SIN('TEST-0015').replace('CURRENT_DATE-1', 'CURRENT_DATE'), restriccion: 'ACEPTADO' },
  { rn: 'RN07', prueba: 'Fallecido a los 45 días', sql: `INSERT INTO persona (radicado, rol, edad, sexo, estado, dias_hasta_fallecimiento) VALUES ('{R1}', 'PEATON', 30, 'HOMBRE', 'FALLECIDO', 45)`, restriccion: 'ck_fallecido_30_dias', codigo: 'VIAL-RN07-01' },
  { rn: 'RN07', prueba: 'Fallecido sin días', sql: `INSERT INTO persona (radicado, rol, edad, sexo, estado, dias_hasta_fallecimiento) VALUES ('{R1}', 'PEATON', 30, 'HOMBRE', 'FALLECIDO', NULL)`, restriccion: 'ck_fallecido_30_dias', codigo: 'VIAL-RN07-01' },
  { rn: 'RN07', prueba: 'Herido con días de fallecimiento', sql: `INSERT INTO persona (radicado, rol, edad, sexo, estado, dias_hasta_fallecimiento) VALUES ('{R1}', 'PEATON', 30, 'HOMBRE', 'HERIDO', 5)`, restriccion: 'ck_fallecido_30_dias', codigo: 'VIAL-RN07-01' },
  { rn: 'RN07', prueba: 'Control (límite): fallecido a los 30 días', sql: `INSERT INTO persona (radicado, rol, edad, sexo, estado, dias_hasta_fallecimiento) VALUES ('{R1}', 'PEATON', 30, 'HOMBRE', 'FALLECIDO', 30)`, restriccion: 'ACEPTADO' },
  { rn: 'RN08', prueba: 'Peatón con vehículo', sql: `INSERT INTO persona (radicado, id_vehiculo, rol, edad, sexo, estado) VALUES ('{R1}', {V1}, 'PEATON', 30, 'HOMBRE', 'ILESO')`, restriccion: 'ck_peaton_sin_vehiculo', codigo: 'VIAL-RN08-01' },
  { rn: 'RN08', prueba: 'Pasajero sin vehículo', sql: `INSERT INTO persona (radicado, rol, edad, sexo, estado) VALUES ('{R1}', 'PASAJERO', 30, 'HOMBRE', 'ILESO')`, restriccion: 'ck_peaton_sin_vehiculo', codigo: 'VIAL-RN08-01' },
  { rn: 'RN08', prueba: 'Control: peatón sin vehículo', sql: `INSERT INTO persona (radicado, rol, edad, sexo, estado) VALUES ('{R1}', 'PEATON', 30, 'HOMBRE', 'ILESO')`, restriccion: 'ACEPTADO' },
  { rn: 'RN08', prueba: 'Persona asociada a un vehículo de OTRO siniestro', sql: `INSERT INTO persona (radicado, id_vehiculo, rol, edad, sexo, estado) VALUES ('{R1}', {V2}, 'PASAJERO', 30, 'HOMBRE', 'ILESO')`, restriccion: 'fk_persona_vehiculo_mismo_siniestro', codigo: 'VIAL-RN08-03' },
  { rn: 'RN09', prueba: 'Segundo conductor en un vehículo', sql: `INSERT INTO persona (radicado, id_vehiculo, rol, edad, sexo, estado) VALUES ('{R1}', {V1}, 'CONDUCTOR', 30, 'HOMBRE', 'ILESO')`, restriccion: 'uq_un_conductor_por_vehiculo', codigo: 'VIAL-RN09-01', estado: 409 },
  { rn: 'RN09', prueba: 'Control: un pasajero más en ese vehículo', sql: `INSERT INTO persona (radicado, id_vehiculo, rol, edad, sexo, estado) VALUES ('{R1}', {V1}, 'PASAJERO', 30, 'HOMBRE', 'ILESO')`, restriccion: 'ACEPTADO' },
  { rn: 'RN11', prueba: 'Edad 150', sql: `INSERT INTO persona (radicado, rol, edad, estado) VALUES ('{R1}', 'PEATON', 150, 'ILESO')`, restriccion: 'persona_edad_check', codigo: 'VIAL-RN11-01' },
  { rn: 'RN11', prueba: 'Edad -1', sql: `INSERT INTO persona (radicado, rol, edad, estado) VALUES ('{R1}', 'PEATON', -1, 'ILESO')`, restriccion: 'persona_edad_check', codigo: 'VIAL-RN11-01' },
  { rn: 'RN11', prueba: 'Control (límite): edad 120', sql: `INSERT INTO persona (radicado, rol, edad, estado) VALUES ('{R1}', 'PEATON', 120, 'ILESO')`, restriccion: 'ACEPTADO' },
  { rn: 'RN11', prueba: 'Límite de velocidad 5 km/h', sql: `INSERT INTO via (nombre, tipo_via, limite_velocidad_kmh) VALUES ('VIA DE PRUEBA 1', 'URBANA', 5)`, restriccion: 'via_limite_velocidad_kmh_check', codigo: 'VIAL-RN11-02' },
  { rn: 'RN11', prueba: 'Límite de velocidad 130 km/h', sql: `INSERT INTO via (nombre, tipo_via, limite_velocidad_kmh) VALUES ('VIA DE PRUEBA 2', 'URBANA', 130)`, restriccion: 'via_limite_velocidad_kmh_check', codigo: 'VIAL-RN11-02' },
  { rn: 'RN11', prueba: 'Control (límite): 10 km/h', sql: `INSERT INTO via (nombre, tipo_via, limite_velocidad_kmh) VALUES ('VIA DE PRUEBA 3', 'URBANA', 10)`, restriccion: 'ACEPTADO' },
  { rn: 'RN11', prueba: 'Costo negativo', sql: `INSERT INTO historial_intervencion (id_via, tipo, descripcion, fecha_inicio, costo) VALUES ({VIA}, 'SEÑALIZACION', 'prueba', CURRENT_DATE, -5000)`, restriccion: 'historial_intervencion_costo_check', codigo: 'VIAL-RN11-03' },
  { rn: 'RN11', prueba: 'Control (límite): costo cero', sql: `INSERT INTO historial_intervencion (id_via, tipo, descripcion, fecha_inicio, costo) VALUES ({VIA}, 'SEÑALIZACION', 'prueba', CURRENT_DATE, 0)`, restriccion: 'ACEPTADO' },
  { rn: 'RN12', prueba: 'Vía y barrio a la vez', sql: `INSERT INTO historial_intervencion (id_via, id_barrio, tipo, descripcion, fecha_inicio) VALUES ({VIA}, {B}, 'SEÑALIZACION', 'prueba', CURRENT_DATE)`, restriccion: 'ck_historial_un_lugar', codigo: 'VIAL-RN12-02' },
  { rn: 'RN12', prueba: 'Sin vía ni barrio', sql: `INSERT INTO historial_intervencion (tipo, descripcion, fecha_inicio) VALUES ('SEÑALIZACION', 'prueba', CURRENT_DATE)`, restriccion: 'ck_historial_un_lugar', codigo: 'VIAL-RN12-02' },
  { rn: 'RN12', prueba: 'Fecha de fin anterior al inicio', sql: `INSERT INTO historial_intervencion (id_via, tipo, descripcion, fecha_inicio, fecha_fin) VALUES ({VIA}, 'SEÑALIZACION', 'prueba', CURRENT_DATE, CURRENT_DATE - 10)`, restriccion: 'historial_intervencion_check', codigo: 'VIAL-RN12-01' },
  { rn: 'RN12', prueba: 'Control: una sola vía, sin fecha de fin', sql: `INSERT INTO historial_intervencion (id_via, tipo, descripcion, fecha_inicio) VALUES ({VIA}, 'SEÑALIZACION', 'prueba', CURRENT_DATE)`, restriccion: 'ACEPTADO' },
];

function reemplazar(sql: string): string {
  return sql.replaceAll('{R1}', R1).replaceAll('{B}', String(B)).replaceAll('{VIA}', String(VIA)).replaceAll('{AG}', String(AG)).replaceAll('{V1}', String(V1)).replaceAll('{V2}', String(V2));
}

describe('RN01 a RN12 directo en la base: restricción exacta + mensaje traducido', () => {
  it.each(casos)('$rn · $prueba', async (c) => {
    const sql = reemplazar(c.sql);
    let obtenido: unknown = 'ACEPTADO';
    try {
      await env.prisma.$transaction(async (tx) => { await tx.$executeRawUnsafe(sql); throw new Error('__deshacer__'); });
    } catch (e) { obtenido = (e as Error).message === '__deshacer__' ? 'ACEPTADO' : e; }

    if (c.restriccion === 'ACEPTADO') { expect(obtenido).toBe('ACEPTADO'); return; }
    expect(obtenido).not.toBe('ACEPTADO');
    const texto = JSON.stringify((obtenido as { meta?: unknown }).meta);
    expect(texto).toContain(c.restriccion);            // la restricción esperada, y no otra, rechazó la operación
    const p = traducirErrorBd(obtenido)!;
    expect(p, 'el traductor debe reconocer el error').not.toBeNull();
    expect(p.codigo).toBe(c.codigo);
    expect(p.estado).toBe(c.estado ?? 422);
    expect(p.detalle).not.toMatch(/violates|constraint|_check|_fkey|_pkey/i);
  });
});
