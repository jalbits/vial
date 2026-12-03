import { describe, expect, it } from 'vitest';
import { REGLAS, RESTRICCIONES_MAPEADAS, traducirErrorBd } from '../../src/shared/errors/traductor-bd.js';

/** Imita la forma real de los errores de Prisma 7 + adaptador pg (verificada contra la base). */
function errorPrisma(sqlstate: string, mensaje: string, constraint?: string, codigoPrisma = 'P2039') {
  return {
    code: codigoPrisma,
    meta: { driverAdapterError: { cause: { originalCode: sqlstate, originalMessage: mensaje, ...(constraint ? { constraint: { index: constraint } } : {}) } } },
  };
}

describe('traductor de errores de PostgreSQL', () => {
  it('traduce un CHECK por el nombre de la restricción (sin depender del idioma)', () => {
    const p = traducirErrorBd(errorPrisma('23514', 'new row for relation "persona" violates check constraint "persona_edad_check"'))!;
    expect(p.codigo).toBe('VIAL-RN11-01');
    expect(p.estado).toBe(422);
    expect(p.detalle).toBe('La edad debe estar entre 0 y 120 años.');
  });

  it('funciona aunque el servidor responda en español', () => {
    const p = traducirErrorBd(errorPrisma('23514', 'el nuevo registro para la relación «siniestro» viola la restricción «check» «siniestro_fecha_check»'))!;
    expect(p.codigo).toBe('VIAL-RN05-01');
  });

  it('usa el nombre de índice que entrega el adaptador para unicidad', () => {
    const p = traducirErrorBd(errorPrisma('23505', 'duplicate key value violates unique constraint "uq_un_conductor_por_vehiculo"', 'uq_un_conductor_por_vehiculo', 'P2002'))!;
    expect(p.codigo).toBe('VIAL-RN09-01');
    expect(p.estado).toBe(409);
  });

  it('un DELETE bloqueado por llave foránea se traduce a VIAL-FK-01 con el contexto', () => {
    const e = errorPrisma('23503', 'update or delete on table "via" violates foreign key constraint "historial_intervencion_id_via_fkey" on table "historial_intervencion"', 'historial_intervencion_id_via_fkey', 'P2003');
    const p = traducirErrorBd(e, { operacion: 'eliminar', objeto: 'la vía 11', dependientes: '3 siniestros' })!;
    expect(p.codigo).toBe('VIAL-FK-01');
    expect(p.detalle).toBe('No se puede eliminar la vía 11: tiene 3 siniestros asociados. Puede consultarlo, pero no borrarlo.');
  });

  it('el mismo error de llave foránea en un INSERT es una referencia inexistente', () => {
    const p = traducirErrorBd(errorPrisma('23503', 'insert or update on table "siniestro" violates foreign key constraint "siniestro_id_via_fkey"', 'siniestro_id_via_fkey', 'P2003'))!;
    expect(p.codigo).toBe('VIAL-REF-01');
    expect(p.detalle).toBe('El vía indicado no existe.');
  });

  it('NOT NULL, texto largo y restricción desconocida tienen respuesta genérica, nunca SQL', () => {
    expect(traducirErrorBd(errorPrisma('23502', 'null value in column "gravedad" violates not-null constraint', undefined, 'P2010'))!.codigo).toBe('VIAL-OBLIG-01');
    expect(traducirErrorBd(errorPrisma('22001', 'value too long for type character varying(60)', undefined, 'P2000'))!.codigo).toBe('VIAL-LONG-01');
    const desconocida = traducirErrorBd(errorPrisma('23514', 'violates check constraint "ck_futura_regla"'))
      ?? null;
    expect(desconocida).toBeNull();
  });

  it('un registro que no existe (P2025) es 404', () => {
    const p = traducirErrorBd({ code: 'P2025' }, { objeto: 'el barrio 99' })!;
    expect(p.codigo).toBe('VIAL-404-01');
  });

  it('un error que no es de la base devuelve null', () => {
    expect(traducirErrorBd(new Error('otro'))).toBeNull();
  });

  it.each(RESTRICCIONES_MAPEADAS)('la restricción %s produce un Problema con mensaje en español y sin SQL', (nombre) => {
    const p = REGLAS[nombre]!({});
    expect(p.codigo).toMatch(/^VIAL-/);
    expect(p.detalle.length).toBeGreaterThan(10);
    expect(p.detalle).not.toMatch(/constraint|violates|SELECT|INSERT|_check|_fkey|_pkey/i);
    expect(p.detalle).not.toMatch(/\{|\}/);
  });
});
