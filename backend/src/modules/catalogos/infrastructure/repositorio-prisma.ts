import type { PrismaClient } from '../../../shared/db/prisma.js';
import { relanzarTraducido } from '../../../shared/errors/relanzar.js';
import type { Agente, Barrio, Dependientes, Factor, RepositorioCatalogos, Via } from '../application/casos-de-uso.js';
import type { TipoVia } from '../domain/tipos.js';

export class RepositorioCatalogosPrisma implements RepositorioCatalogos {
  constructor(private readonly prisma: PrismaClient) {}

  async barrios(): Promise<Barrio[]> {
    return (await this.prisma.barrio.findMany({ orderBy: { nombre: 'asc' } })).map((b) => ({ id: b.id_barrio, nombre: b.nombre }));
  }

  async vias(): Promise<Via[]> {
    return (await this.prisma.via.findMany({ orderBy: { nombre: 'asc' } }))
      .map((v) => ({ id: v.id_via, nombre: v.nombre, tipoVia: v.tipo_via, limiteVelocidadKmh: v.limite_velocidad_kmh }));
  }

  async agentes(): Promise<Agente[]> {
    return (await this.prisma.agente.findMany({ orderBy: { codigo_agente: 'asc' } }))
      .map((a) => ({ id: a.id_agente, codigo: a.codigo_agente, nombre: a.nombre_completo, entidad: a.entidad }));
  }

  async factores(): Promise<Factor[]> {
    return (await this.prisma.factor.findMany({ orderBy: { codigo_ipat: 'asc' } }))
      .map((f) => ({ id: f.id_factor, codigoIpat: f.codigo_ipat, nombre: f.nombre, categoria: f.categoria }));
  }

  async crearBarrio(nombre: string): Promise<Barrio> {
    try {
      const b = await this.prisma.barrio.create({ data: { nombre } });
      return { id: b.id_barrio, nombre: b.nombre };
    } catch (e) { relanzarTraducido(e); }
  }

  async crearVia(d: { nombre: string; tipoVia?: TipoVia | undefined; limiteVelocidadKmh?: number | undefined }): Promise<Via> {
    try {
      const v = await this.prisma.via.create({ data: { nombre: d.nombre, tipo_via: d.tipoVia ?? null, limite_velocidad_kmh: d.limiteVelocidadKmh ?? null } });
      return { id: v.id_via, nombre: v.nombre, tipoVia: v.tipo_via, limiteVelocidadKmh: v.limite_velocidad_kmh };
    } catch (e) { relanzarTraducido(e); }
  }

  async dependientesBarrio(id: number): Promise<Dependientes | null> {
    const b = await this.prisma.barrio.findUnique({ where: { id_barrio: id }, select: { _count: { select: { siniestro: true, historial_intervencion: true } } } });
    return b ? { siniestros: b._count.siniestro, intervenciones: b._count.historial_intervencion } : null;
  }

  async dependientesVia(id: number): Promise<Dependientes | null> {
    const v = await this.prisma.via.findUnique({ where: { id_via: id }, select: { _count: { select: { siniestro: true, historial_intervencion: true } } } });
    return v ? { siniestros: v._count.siniestro, intervenciones: v._count.historial_intervencion } : null;
  }

  async eliminarBarrio(id: number): Promise<void> {
    try { await this.prisma.barrio.delete({ where: { id_barrio: id } }); }
    catch (e) { relanzarTraducido(e, { operacion: 'eliminar', objeto: `el barrio ${id}` }); }
  }

  async eliminarVia(id: number): Promise<void> {
    try { await this.prisma.via.delete({ where: { id_via: id } }); }
    catch (e) { relanzarTraducido(e, { operacion: 'eliminar', objeto: `la vía ${id}` }); }
  }
}
