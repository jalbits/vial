import type { PrismaClient } from '../../../shared/db/prisma.js';
import { aFechaSql, deFechaSql } from '../../../shared/domain/fecha.js';
import { relanzarTraducido } from '../../../shared/errors/relanzar.js';
import type { DatosIntervencion } from '../domain/intervencion.js';
import type { FiltrosIntervenciones, Intervencion, RepositorioIntervenciones } from '../application/casos-de-uso.js';

const incluir = { via: { select: { id_via: true, nombre: true } }, barrio: { select: { id_barrio: true, nombre: true } } } as const;

type Fila = {
  id_intervencion: number; tipo: string; descripcion: string; fecha_inicio: Date; fecha_fin: Date | null; costo: { toNumber(): number } | null;
  via: { id_via: number; nombre: string } | null; barrio: { id_barrio: number; nombre: string } | null;
};

const aDominio = (f: Fila): Intervencion => ({
  id: f.id_intervencion,
  via: f.via ? { id: f.via.id_via, nombre: f.via.nombre } : null,
  barrio: f.barrio ? { id: f.barrio.id_barrio, nombre: f.barrio.nombre } : null,
  tipo: f.tipo, descripcion: f.descripcion,
  fechaInicio: deFechaSql(f.fecha_inicio), fechaFin: f.fecha_fin ? deFechaSql(f.fecha_fin) : null,
  costo: f.costo ? f.costo.toNumber() : null,
});

const datos = (d: DatosIntervencion) => ({
  id_via: d.idVia ?? null, id_barrio: d.idBarrio ?? null, tipo: d.tipo, descripcion: d.descripcion,
  fecha_inicio: aFechaSql(d.fechaInicio), fecha_fin: d.fechaFin ? aFechaSql(d.fechaFin) : null, costo: d.costo ?? null,
});

export class RepositorioIntervencionesPrisma implements RepositorioIntervenciones {
  constructor(private readonly prisma: PrismaClient) {}

  async crear(d: DatosIntervencion): Promise<Intervencion> {
    try { return aDominio(await this.prisma.historial_intervencion.create({ data: datos(d), include: incluir })); }
    catch (e) { relanzarTraducido(e); }
  }

  async listar(f: FiltrosIntervenciones): Promise<Intervencion[]> {
    const filas = await this.prisma.historial_intervencion.findMany({
      where: { ...(f.idVia !== undefined ? { id_via: f.idVia } : {}), ...(f.idBarrio !== undefined ? { id_barrio: f.idBarrio } : {}), ...(f.tipo ? { tipo: f.tipo } : {}) },
      orderBy: [{ fecha_inicio: 'desc' }, { id_intervencion: 'desc' }], include: incluir,
    });
    return filas.map(aDominio);
  }

  async obtener(id: number): Promise<Intervencion | null> {
    const f = await this.prisma.historial_intervencion.findUnique({ where: { id_intervencion: id }, include: incluir });
    return f ? aDominio(f) : null;
  }

  async actualizar(id: number, d: DatosIntervencion): Promise<Intervencion> {
    try { return aDominio(await this.prisma.historial_intervencion.update({ where: { id_intervencion: id }, data: datos(d), include: incluir })); }
    catch (e) { relanzarTraducido(e, { objeto: `la intervención ${id}` }); }
  }

  async eliminar(id: number): Promise<void> {
    try { await this.prisma.historial_intervencion.delete({ where: { id_intervencion: id } }); }
    catch (e) { relanzarTraducido(e, { operacion: 'eliminar', objeto: `la intervención ${id}` }); }
  }
}
