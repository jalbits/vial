import { problema } from '../../../shared/errors/catalogo.js';
import { Problema } from '../../../shared/errors/problema.js';
import { relanzarTraducido } from '../../../shared/errors/relanzar.js';
import { aFechaSql, aHoraSql, deFechaSql, deHoraSql } from '../../../shared/domain/fecha.js';
import type { PrismaClient } from '../../../shared/db/prisma.js';
import type { ClaseSiniestro, Diseno, EstadoPersona, Gravedad, Origen, RolPersona } from '../../../shared/domain/valores.js';
import { SiniestroRegistrado, type InfoEliminacion, type SiniestroNuevo } from '../domain/siniestro.js';
import type {
  ConsultasSiniestros, DetalleSiniestro, FiltrosSiniestros, Pagina, Paginacion, RepositorioSiniestros, ResumenSiniestro,
} from '../application/puertos.js';

/** Implementación de los puertos con Prisma. Aquí (y solo aquí) se conoce el esquema de la base. */
export class RepositorioSiniestrosPrisma implements RepositorioSiniestros {
  constructor(private readonly prisma: PrismaClient) {}

  async registrar(s: SiniestroNuevo): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        // RN03: cada código de hipótesis debe existir en el catálogo oficial del IPAT
        const factores = await tx.factor.findMany({ where: { codigo_ipat: { in: s.hipotesis } }, select: { id_factor: true, codigo_ipat: true } });
        const porCodigo = new Map(factores.map((f) => [f.codigo_ipat, f.id_factor]));
        const faltan = s.hipotesis.filter((c) => !porCodigo.has(c));
        if (faltan.length) throw problema('VIAL-RN03-02', { codigo: faltan.join(', ') });

        await tx.siniestro.create({
          data: {
            radicado: s.radicado,
            fecha: aFechaSql(s.fecha),
            hora: s.hora ? aHoraSql(s.hora) : null,
            direccion: s.direccion ?? null,
            latitud: s.latitud ?? null,
            longitud: s.longitud ?? null,
            clase: s.clase ?? null,
            gravedad: s.gravedad,
            diseno: s.diseno ?? null,
            origen_registro: 'IPAT',
            id_barrio: s.idBarrio ?? null,
            id_via: s.idVia ?? null,
            id_agente: s.idAgente ?? null,
          },
        });

        const idPorRef = new Map<string, number>();
        for (const v of s.vehiculos) {
          const creado = await tx.vehiculo.create({
            data: { radicado: s.radicado, clase_vehiculo: v.claseVehiculo, placa: v.placa ?? null, servicio: v.servicio ?? null, se_dio_a_la_fuga: v.seDioALaFuga },
            select: { id_vehiculo: true },
          });
          idPorRef.set(v.ref, creado.id_vehiculo);
        }

        if (s.personas.length) {
          await tx.persona.createMany({
            data: s.personas.map((p) => ({
              radicado: s.radicado,
              id_vehiculo: p.vehiculoRef ? idPorRef.get(p.vehiculoRef)! : null,
              rol: p.rol,
              edad: p.edad ?? null,
              sexo: p.sexo ?? null,
              usaba_proteccion: p.usabaProteccion ?? null,
              estado: p.estado,
              dias_hasta_fallecimiento: p.diasHastaFallecimiento ?? null,
            })),
          });
        }
        await tx.hipotesis.createMany({ data: s.hipotesis.map((c) => ({ radicado: s.radicado, id_factor: porCodigo.get(c)! })) });
      });
    } catch (e) {
      if (e instanceof Problema) throw e;
      relanzarTraducido(e, { radicado: s.radicado });
    }
  }

  async modificar<T>(radicado: string, operacion: (s: SiniestroRegistrado) => T): Promise<T> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Bloqueo de la fila: dos actualizaciones simultáneas del mismo siniestro se serializan (RN06 sin carreras)
        const bloqueo = await tx.$queryRaw<{ radicado: string }[]>`SELECT radicado FROM siniestro WHERE radicado = ${radicado} FOR UPDATE`;
        if (bloqueo.length === 0) throw problema('VIAL-404-01', { recurso: `el siniestro ${radicado}` });

        const fila = await tx.siniestro.findUniqueOrThrow({
          where: { radicado },
          select: {
            radicado: true, origen_registro: true, gravedad: true,
            persona: { select: { id_persona: true, rol: true, estado: true, dias_hasta_fallecimiento: true } },
            hipotesis: { select: { id_factor: true, factor: { select: { codigo_ipat: true } } } },
          },
        });
        const agregado = new SiniestroRegistrado(
          fila.radicado,
          fila.origen_registro as Origen,
          fila.gravedad as Gravedad,
          fila.persona.map((p) => ({ id: p.id_persona, rol: p.rol as RolPersona, estado: p.estado as EstadoPersona, dias: p.dias_hasta_fallecimiento })),
          fila.hipotesis.map((h) => ({ idFactor: h.id_factor, codigoIpat: h.factor.codigo_ipat })),
        );

        const resultado = operacion(agregado);

        const c = agregado.cambios;
        for (const p of c.personas) {
          await tx.persona.update({ where: { id_persona: p.id }, data: { estado: p.estado, dias_hasta_fallecimiento: p.dias } });
        }
        if (c.gravedad) await tx.siniestro.update({ where: { radicado }, data: { gravedad: c.gravedad } });
        for (const idFactor of c.hipotesisEliminadas) {
          await tx.hipotesis.delete({ where: { radicado_id_factor: { radicado, id_factor: idFactor } } });
        }
        return resultado;
      });
    } catch (e) {
      if (e instanceof Problema) throw e;
      relanzarTraducido(e, { radicado });
    }
  }

  async infoEliminacion(radicado: string): Promise<InfoEliminacion | null> {
    const s = await this.prisma.siniestro.findUnique({
      where: { radicado },
      select: { origen_registro: true, _count: { select: { vehiculo: true, persona: true, hipotesis: true } } },
    });
    if (!s) return null;
    return { origen: s.origen_registro as Origen, vehiculos: s._count.vehiculo, personas: s._count.persona, hipotesis: s._count.hipotesis };
  }

  async eliminar(radicado: string): Promise<void> {
    try {
      await this.prisma.siniestro.delete({ where: { radicado } });
    } catch (e) {
      relanzarTraducido(e, { operacion: 'eliminar', objeto: 'el siniestro', radicado });
    }
  }
}

const num = (d: { toNumber(): number } | null): number | null => (d === null ? null : d.toNumber());

export class ConsultasSiniestrosPrisma implements ConsultasSiniestros {
  constructor(private readonly prisma: PrismaClient) {}

  async listar(f: FiltrosSiniestros, p: Paginacion): Promise<Pagina<ResumenSiniestro>> {
    const where = {
      ...((f.desde || f.hasta) ? { fecha: { ...(f.desde ? { gte: aFechaSql(f.desde) } : {}), ...(f.hasta ? { lte: aFechaSql(f.hasta) } : {}) } } : {}),
      ...(f.idBarrio !== undefined ? { id_barrio: f.idBarrio } : {}),
      ...(f.idVia !== undefined ? { id_via: f.idVia } : {}),
      ...(f.gravedad ? { gravedad: f.gravedad } : {}),
      ...(f.clase ? { clase: f.clase satisfies ClaseSiniestro } : {}),
      ...(f.origen ? { origen_registro: f.origen } : {}),
      ...(f.radicado ? { radicado: { startsWith: f.radicado } } : {}),
    };
    const [total, filas] = await Promise.all([
      this.prisma.siniestro.count({ where }),
      this.prisma.siniestro.findMany({
        where,
        orderBy: [{ fecha: 'desc' }, { radicado: 'desc' }],
        skip: (p.pagina - 1) * p.porPagina,
        take: p.porPagina,
        include: {
          barrio: { select: { id_barrio: true, nombre: true } },
          via: { select: { id_via: true, nombre: true } },
          agente: { select: { id_agente: true, codigo_agente: true } },
          _count: { select: { vehiculo: true, persona: true, hipotesis: true } },
        },
      }),
    ]);
    return {
      datos: filas.map((s) => ({
        radicado: s.radicado, fecha: deFechaSql(s.fecha), hora: deHoraSql(s.hora), direccion: s.direccion, clase: s.clase,
        gravedad: s.gravedad, diseno: s.diseno, origen: s.origen_registro,
        barrio: s.barrio ? { id: s.barrio.id_barrio, nombre: s.barrio.nombre } : null,
        via: s.via ? { id: s.via.id_via, nombre: s.via.nombre } : null,
        agente: s.agente ? { id: s.agente.id_agente, codigo: s.agente.codigo_agente } : null,
        vehiculos: s._count.vehiculo, personas: s._count.persona, hipotesis: s._count.hipotesis,
      })),
      total, pagina: p.pagina, porPagina: p.porPagina, paginas: Math.max(1, Math.ceil(total / p.porPagina)),
    };
  }

  async obtener(radicado: string): Promise<DetalleSiniestro | null> {
    const s = await this.prisma.siniestro.findUnique({
      where: { radicado },
      include: {
        barrio: { select: { id_barrio: true, nombre: true } },
        via: { select: { id_via: true, nombre: true } },
        agente: { select: { id_agente: true, codigo_agente: true } },
        vehiculo: { orderBy: { id_vehiculo: 'asc' } },
        persona: { orderBy: { id_persona: 'asc' } },
        hipotesis: { include: { factor: true }, orderBy: { id_factor: 'asc' } },
      },
    });
    if (!s) return null;
    return {
      radicado: s.radicado, fecha: deFechaSql(s.fecha), hora: deHoraSql(s.hora), direccion: s.direccion, clase: s.clase,
      gravedad: s.gravedad, diseno: s.diseno, origen: s.origen_registro,
      latitud: num(s.latitud), longitud: num(s.longitud),
      barrio: s.barrio ? { id: s.barrio.id_barrio, nombre: s.barrio.nombre } : null,
      via: s.via ? { id: s.via.id_via, nombre: s.via.nombre } : null,
      agente: s.agente ? { id: s.agente.id_agente, codigo: s.agente.codigo_agente } : null,
      vehiculos: s.vehiculo.map((v) => ({ id: v.id_vehiculo, claseVehiculo: v.clase_vehiculo, placa: v.placa, servicio: v.servicio, seDioALaFuga: v.se_dio_a_la_fuga })),
      personas: s.persona.map((p) => ({ id: p.id_persona, idVehiculo: p.id_vehiculo, rol: p.rol, edad: p.edad, sexo: p.sexo, usabaProteccion: p.usaba_proteccion, estado: p.estado, diasHastaFallecimiento: p.dias_hasta_fallecimiento })),
      hipotesis: s.hipotesis.map((h) => ({ codigoIpat: h.factor.codigo_ipat, nombre: h.factor.nombre, categoria: h.factor.categoria })),
    };
  }
}
