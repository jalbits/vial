import { problema } from '../../../shared/errors/catalogo.js';
import type { TipoVia } from '../domain/tipos.js';

export interface Barrio { id: number; nombre: string }
export interface Via { id: number; nombre: string; tipoVia: string | null; limiteVelocidadKmh: number | null }
export interface Agente { id: number; codigo: string; nombre: string; entidad: string }
export interface Factor { id: number; codigoIpat: string; nombre: string; categoria: string }
export interface Dependientes { siniestros: number; intervenciones: number }

export interface RepositorioCatalogos {
  barrios(): Promise<Barrio[]>;
  vias(): Promise<Via[]>;
  agentes(): Promise<Agente[]>;
  factores(): Promise<Factor[]>;
  crearBarrio(nombre: string): Promise<Barrio>;
  crearVia(datos: { nombre: string; tipoVia?: TipoVia | undefined; limiteVelocidadKmh?: number | undefined }): Promise<Via>;
  dependientesBarrio(id: number): Promise<Dependientes | null>;
  dependientesVia(id: number): Promise<Dependientes | null>;
  eliminarBarrio(id: number): Promise<void>;
  eliminarVia(id: number): Promise<void>;
}

export class ConsultarCatalogos {
  constructor(private readonly repo: RepositorioCatalogos) {}
  barrios() { return this.repo.barrios(); }
  vias() { return this.repo.vias(); }
  agentes() { return this.repo.agentes(); }
  factores() { return this.repo.factores(); }
}

export class CrearCatalogo {
  constructor(private readonly repo: RepositorioCatalogos) {}
  barrio(nombre: string) { return this.repo.crearBarrio(nombre); }
  via(datos: { nombre: string; tipoVia?: TipoVia | undefined; limiteVelocidadKmh?: number | undefined }) { return this.repo.crearVia(datos); }
}

/** Cifra con separador de miles en español de Colombia: 1.238, no 1238. */
const cifra = (n: number) => n.toLocaleString('es-CO');

export function textoDependientes(d: Dependientes): string {
  const partes = [
    d.siniestros ? `${cifra(d.siniestros)} siniestro${d.siniestros === 1 ? '' : 's'}` : null,
    d.intervenciones ? `${cifra(d.intervenciones)} ${d.intervenciones === 1 ? 'intervención' : 'intervenciones'}` : null,
  ].filter((x): x is string => x !== null);
  return partes.join(' y ');
}

/**
 * Integridad referencial protegida: un barrio o una vía con siniestros o intervenciones NO se elimina.
 * Se cuenta primero para dar un mensaje con cifras; la llave foránea sigue siendo la garantía final
 * (si alguien insertara un siniestro justo después del conteo, la base rechaza el DELETE).
 */
export class EliminarCatalogo {
  constructor(private readonly repo: RepositorioCatalogos) {}

  async barrio(id: number): Promise<void> {
    const d = await this.repo.dependientesBarrio(id);
    if (!d) throw problema('VIAL-404-01', { recurso: `el barrio ${id}` });
    const t = textoDependientes(d);
    if (t) throw problema('VIAL-FK-01', { objeto: `el barrio ${id}`, dependientes: t });
    await this.repo.eliminarBarrio(id);
  }

  async via(id: number): Promise<void> {
    const d = await this.repo.dependientesVia(id);
    if (!d) throw problema('VIAL-404-01', { recurso: `la vía ${id}` });
    const t = textoDependientes(d);
    if (t) throw problema('VIAL-FK-01', { objeto: `la vía ${id}`, dependientes: t });
    await this.repo.eliminarVia(id);
  }
}
