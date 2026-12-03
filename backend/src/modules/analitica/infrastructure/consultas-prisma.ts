import { Prisma, type PrismaClient } from '../../../shared/db/prisma.js';
import type { ConsultasAnaliticas, FilaEstadistica, ViaCritica } from '../application/casos-de-uso.js';

export class ConsultasAnaliticasPrisma implements ConsultasAnaliticas {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * RN13 con la interpretación confirmada por el equipo (8-nov-2026, Trabajo 8, fase 5):
   * frecuencia relativa = siniestros de la vía / máximo entre vías;
   * letalidad relativa = (siniestros con muertos / siniestros de la vía) / máximo de esa razón entre vías;
   * índice = 0,5 × frecuencia relativa + 0,5 × letalidad relativa. Solo siniestros IPAT.
   * Los máximos se calculan sobre TODAS las vías; el umbral solo decide quién entra al listado.
   */
  async viasCriticas(umbral: number, limite: number): Promise<ViaCritica[]> {
    const filas = await this.prisma.$queryRaw<{ id_via: number; via: string; siniestros: number; con_muertos: number; frecuencia_relativa: number; letalidad_relativa: number; indice: number }[]>(Prisma.sql`
      WITH por_via AS (
        SELECT v.id_via, v.nombre AS via, COUNT(*)::int AS siniestros,
               (COUNT(*) FILTER (WHERE s.gravedad = 'CON MUERTOS'))::int AS con_muertos
        FROM siniestro s JOIN via v ON v.id_via = s.id_via
        WHERE s.origen_registro = 'IPAT'
        GROUP BY v.id_via, v.nombre
      ), rel AS (
        SELECT id_via, via, siniestros, con_muertos,
               siniestros::numeric / MAX(siniestros) OVER () AS frec_rel,
               (con_muertos::numeric / siniestros) / NULLIF(MAX(con_muertos::numeric / siniestros) OVER (), 0) AS let_rel
        FROM por_via
      )
      SELECT id_via, via, siniestros, con_muertos,
             ROUND(frec_rel, 3)::float8 AS frecuencia_relativa,
             ROUND(COALESCE(let_rel, 0), 3)::float8 AS letalidad_relativa,
             ROUND(0.5 * frec_rel + 0.5 * COALESCE(let_rel, 0), 3)::float8 AS indice
      FROM rel
      WHERE siniestros >= ${umbral}
      ORDER BY indice DESC, via
      LIMIT ${limite}`);
    return filas.map((f) => ({
      idVia: f.id_via, via: f.via, siniestros: f.siniestros, conMuertos: f.con_muertos,
      frecuenciaRelativa: f.frecuencia_relativa, letalidadRelativa: f.letalidad_relativa, indice: f.indice, entraAlListado: true,
    }));
  }

  /** Misma definición que `vista_estadisticas_publicas` de la entrega 6, sin crear la vista (el modelo no cambia). */
  async estadisticasPublicas(anio?: number): Promise<FilaEstadistica[]> {
    const filtro = anio === undefined ? Prisma.empty : Prisma.sql`WHERE EXTRACT(YEAR FROM s.fecha) = ${anio}`;
    const filas = await this.prisma.$queryRaw<{ anio: number; clase: string | null; gravedad: string; barrio: string | null; siniestros: number }[]>(Prisma.sql`
      SELECT EXTRACT(YEAR FROM s.fecha)::int AS anio, s.clase, s.gravedad, b.nombre AS barrio, COUNT(*)::int AS siniestros
      FROM siniestro s LEFT JOIN barrio b ON b.id_barrio = s.id_barrio
      ${filtro}
      GROUP BY 1, 2, 3, 4
      ORDER BY 1 DESC, 5 DESC, 2, 3, 4`);
    return filas;
  }
}
