import { problema } from '../../../shared/errors/catalogo.js';
import type { TipoIntervencion } from '../../../shared/domain/valores.js';
import { validarIntervencion, type DatosIntervencion } from '../domain/intervencion.js';

export interface Intervencion {
  id: number;
  via: { id: number; nombre: string } | null;
  barrio: { id: number; nombre: string } | null;
  tipo: string;
  descripcion: string;
  fechaInicio: string;
  fechaFin: string | null;
  costo: number | null;
}

export interface FiltrosIntervenciones { idVia?: number | undefined; idBarrio?: number | undefined; tipo?: TipoIntervencion | undefined }

export interface CambiosIntervencion {
  tipo?: TipoIntervencion | undefined;
  descripcion?: string | undefined;
  fechaInicio?: string | undefined;
  /** null = quitar la fecha de fin */
  fechaFin?: string | null | undefined;
  costo?: number | null | undefined;
}

export interface RepositorioIntervenciones {
  crear(d: DatosIntervencion): Promise<Intervencion>;
  listar(f: FiltrosIntervenciones): Promise<Intervencion[]>;
  obtener(id: number): Promise<Intervencion | null>;
  actualizar(id: number, d: DatosIntervencion): Promise<Intervencion>;
  eliminar(id: number): Promise<void>;
}

export class GestionarIntervenciones {
  constructor(private readonly repo: RepositorioIntervenciones) {}

  async crear(d: DatosIntervencion) {
    validarIntervencion(d);
    return this.repo.crear(d);
  }

  listar(f: FiltrosIntervenciones) { return this.repo.listar(f); }

  async obtener(id: number) {
    const i = await this.repo.obtener(id);
    if (!i) throw problema('VIAL-404-01', { recurso: `la intervención ${id}` });
    return i;
  }

  /** El lugar (vía o barrio) no se cambia: para otro lugar se registra otra intervención. */
  async actualizar(id: number, c: CambiosIntervencion) {
    const actual = await this.obtener(id);
    const fusionado: DatosIntervencion = {
      idVia: actual.via?.id,
      idBarrio: actual.barrio?.id,
      tipo: c.tipo ?? (actual.tipo as TipoIntervencion),
      descripcion: c.descripcion ?? actual.descripcion,
      fechaInicio: c.fechaInicio ?? actual.fechaInicio,
      fechaFin: c.fechaFin === undefined ? (actual.fechaFin ?? undefined) : (c.fechaFin ?? undefined),
      costo: c.costo === undefined ? (actual.costo ?? undefined) : (c.costo ?? undefined),
    };
    validarIntervencion(fusionado);
    return this.repo.actualizar(id, fusionado);
  }

  async eliminar(id: number) {
    await this.obtener(id);
    await this.repo.eliminar(id);
  }
}
