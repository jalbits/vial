import type { Gravedad, ClaseSiniestro, Origen } from '../../../shared/domain/valores.js';
import type { InfoEliminacion, SiniestroNuevo, SiniestroRegistrado } from '../domain/siniestro.js';

/** Puerto de escritura (lo define la aplicación; lo implementa la infraestructura con Prisma). */
export interface RepositorioSiniestros {
  /** Inserta siniestro, vehículos, personas e hipótesis en UNA transacción. */
  registrar(s: SiniestroNuevo): Promise<void>;
  /**
   * Abre una transacción, bloquea el siniestro (FOR UPDATE), lo carga como agregado, ejecuta la operación de
   * dominio y persiste los cambios que esta registró. Evita pérdidas de actualización en la RN06.
   */
  modificar<T>(radicado: string, operacion: (s: SiniestroRegistrado) => T): Promise<T>;
  infoEliminacion(radicado: string): Promise<InfoEliminacion | null>;
  eliminar(radicado: string): Promise<void>;
}

export interface FiltrosSiniestros {
  desde?: string | undefined;
  hasta?: string | undefined;
  idBarrio?: number | undefined;
  idVia?: number | undefined;
  gravedad?: Gravedad | undefined;
  clase?: ClaseSiniestro | undefined;
  origen?: Origen | undefined;
  radicado?: string | undefined;
}

export interface Paginacion { pagina: number; porPagina: number }

export interface Pagina<T> { datos: T[]; total: number; pagina: number; porPagina: number; paginas: number }

export interface ResumenSiniestro {
  radicado: string;
  fecha: string;
  hora: string | null;
  direccion: string | null;
  clase: string | null;
  gravedad: string;
  diseno: string | null;
  origen: string;
  barrio: { id: number; nombre: string } | null;
  via: { id: number; nombre: string } | null;
  agente: { id: number; codigo: string } | null;
  vehiculos: number;
  personas: number;
  hipotesis: number;
}

export interface DetalleSiniestro extends Omit<ResumenSiniestro, 'vehiculos' | 'personas' | 'hipotesis'> {
  latitud: number | null;
  longitud: number | null;
  vehiculos: { id: number; claseVehiculo: string; placa: string | null; servicio: string | null; seDioALaFuga: boolean }[];
  personas: { id: number; idVehiculo: number | null; rol: string; edad: number | null; sexo: string | null; usabaProteccion: boolean | null; estado: string; diasHastaFallecimiento: number | null }[];
  hipotesis: { codigoIpat: string; nombre: string; categoria: string }[];
}

/** Puerto de lectura (consultas): no pasa por el dominio porque no cambia el estado. */
export interface ConsultasSiniestros {
  listar(filtros: FiltrosSiniestros, paginacion: Paginacion): Promise<Pagina<ResumenSiniestro>>;
  obtener(radicado: string): Promise<DetalleSiniestro | null>;
}
