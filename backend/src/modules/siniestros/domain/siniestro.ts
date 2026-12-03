import { problema } from '../../../shared/errors/catalogo.js';
import { Problema } from '../../../shared/errors/problema.js';
import { fechaFormatoLocal, type Reloj } from '../../../shared/domain/fecha.js';
import {
  MAX_DIAS_FALLECIMIENTO,
  type ClaseSiniestro, type ClaseVehiculo, type Diseno, type EstadoPersona, type Gravedad,
  type Origen, type RolPersona, type Servicio, type Sexo,
} from '../../../shared/domain/valores.js';

/**
 * Agregado SINIESTRO (DDD ligero). Concentra las invariantes que atraviesan varias filas y que la base de
 * datos NO garantiza con restricciones: RN06 (gravedad por desenlace), RN10 (al menos una hipótesis) y las
 * relaciones persona-vehículo previas a la inserción (RN08, RN09). Las demás reglas las hace cumplir la base.
 */

export interface DatosVehiculo {
  ref: string;
  claseVehiculo: ClaseVehiculo;
  placa?: string | undefined;
  servicio?: Servicio | undefined;
  seDioALaFuga: boolean;
}

export interface DatosPersona {
  vehiculoRef?: string | undefined;
  rol: RolPersona;
  edad?: number | undefined;
  sexo?: Sexo | undefined;
  usabaProteccion?: boolean | undefined;
  estado: EstadoPersona;
  diasHastaFallecimiento?: number | undefined;
}

export interface DatosRegistro {
  radicado: string;
  fecha: string;
  hora?: string | undefined;
  direccion?: string | undefined;
  latitud?: number | undefined;
  longitud?: number | undefined;
  clase?: ClaseSiniestro | undefined;
  diseno?: Diseno | undefined;
  /** Opcional: si se envía, debe coincidir con la que se deriva de las personas (RN06). */
  gravedad?: Gravedad | undefined;
  idBarrio?: number | undefined;
  idVia?: number | undefined;
  idAgente?: number | undefined;
  vehiculos: DatosVehiculo[];
  personas: DatosPersona[];
  /** Códigos oficiales del IPAT (tabla 3 del manual), p. ej. '116'. */
  hipotesis: string[];
}

export interface SiniestroNuevo extends Omit<DatosRegistro, 'gravedad'> {
  gravedad: Gravedad;
  origen: Extract<Origen, 'IPAT'>;
}

/** RN06: la gravedad es la de la persona más afectada (solo daños < con heridos < con muertos). */
export function gravedadDesde(estados: readonly EstadoPersona[]): Gravedad {
  if (estados.includes('FALLECIDO')) return 'CON MUERTOS';
  if (estados.includes('HERIDO')) return 'CON HERIDOS';
  return 'SOLO DAÑOS';
}

function validarFallecimiento(estado: EstadoPersona, dias: number | null | undefined, campo: string): Problema | null {
  if (estado === 'FALLECIDO') {
    const ok = dias !== null && dias !== undefined && Number.isInteger(dias) && dias >= 0 && dias <= MAX_DIAS_FALLECIMIENTO;
    return ok ? null : problema('VIAL-RN07-01', {}, { campo });
  }
  return dias !== null && dias !== undefined ? problema('VIAL-RN07-02', {}, { campo }) : null;
}

/** Registra un siniestro IPAT nuevo: valida las invariantes del agregado y deriva la gravedad. */
export function registrarSiniestro(datos: DatosRegistro, reloj: Reloj): SiniestroNuevo {
  const errores: Problema[] = [];

  // RN05: fecha no futura (la hoja de cálculo dice "hoy" en hora de Colombia)
  const hoy = reloj.hoy();
  if (datos.fecha > hoy) errores.push(problema('VIAL-RN05-01', { hoy: fechaFormatoLocal(hoy) }));

  // RN02: un siniestro IPAT exige agente, barrio y vía; las coordenadas van en pareja
  const faltantes = [
    datos.idAgente === undefined ? 'agente' : null,
    datos.idBarrio === undefined ? 'barrio' : null,
    datos.idVia === undefined ? 'vía' : null,
  ].filter((x): x is string => x !== null);
  if (faltantes.length) errores.push(problema('VIAL-RN02-01', { faltantes: faltantes.join(', ') }, { campo: faltantes.map((f) => ({ agente: 'idAgente', barrio: 'idBarrio', 'vía': 'idVia' })[f]).join(',') }));
  if ((datos.latitud === undefined) !== (datos.longitud === undefined)) errores.push(problema('VIAL-RN02-02'));

  // RN10: al menos una hipótesis; sin repetidas
  if (datos.hipotesis.length === 0) errores.push(problema('VIAL-RN10-01'));
  const repetidas = datos.hipotesis.filter((c, i) => datos.hipotesis.indexOf(c) !== i);
  if (repetidas.length) errores.push(problema('VIAL-DUP-01', { detalle: `hipótesis repetida: ${[...new Set(repetidas)].join(', ')}` }, { campo: 'hipotesis' }));

  // Vehículos: referencias locales únicas
  const refs = new Set<string>();
  datos.vehiculos.forEach((v, i) => {
    if (refs.has(v.ref)) errores.push(problema('VIAL-DUP-01', { detalle: `referencia de vehículo repetida: ${v.ref}` }, { campo: `vehiculos.${i}.ref` }));
    refs.add(v.ref);
  });

  // Personas: RN07, RN08 y RN09
  const conductores = new Map<string, number>();
  datos.personas.forEach((p, i) => {
    const base = `personas.${i}`;
    if (p.rol === 'PEATON') {
      if (p.vehiculoRef !== undefined) errores.push(problema('VIAL-RN08-01', {}, { campo: `${base}.vehiculoRef` }));
    } else if (p.vehiculoRef === undefined) {
      errores.push(problema('VIAL-RN08-02', { rol: p.rol.toLowerCase() }, { campo: `${base}.vehiculoRef` }));
    } else if (!refs.has(p.vehiculoRef)) {
      errores.push(problema('VIAL-RN08-03', {}, { campo: `${base}.vehiculoRef` }));
    }
    if (p.rol === 'CONDUCTOR' && p.vehiculoRef !== undefined) {
      conductores.set(p.vehiculoRef, (conductores.get(p.vehiculoRef) ?? 0) + 1);
    }
    const f = validarFallecimiento(p.estado, p.diasHastaFallecimiento, `${base}.diasHastaFallecimiento`);
    if (f) errores.push(f);
  });
  for (const [ref, n] of conductores) {
    if (n > 1) {
      const v = datos.vehiculos.find((x) => x.ref === ref);
      errores.push(problema('VIAL-RN09-01', { vehiculo: v?.placa ?? ref }, { campo: 'personas' }));
    }
  }

  // RN06: la gravedad se deriva; si la persona usuaria la envía, debe coincidir
  const gravedad = gravedadDesde(datos.personas.map((p) => p.estado));
  if (datos.gravedad !== undefined && datos.gravedad !== gravedad) {
    errores.push(problema('VIAL-RN06-01', { esperada: gravedad }));
  }

  if (errores.length) throw Problema.agrupar(errores);
  const { gravedad: _enviada, ...resto } = datos;
  return { ...resto, gravedad, origen: 'IPAT' };
}

// ----------------------------------------------------------------------------------------------------------
// Siniestro ya registrado: seguimiento a 30 días (RN06, RN07) y hipótesis (RN10)
// ----------------------------------------------------------------------------------------------------------

export interface PersonaRegistrada {
  id: number;
  rol: RolPersona;
  estado: EstadoPersona;
  dias: number | null;
}

export interface HipotesisRegistrada {
  idFactor: number;
  codigoIpat: string;
}

export interface CambiosPendientes {
  personas: { id: number; estado: EstadoPersona; dias: number | null }[];
  gravedad?: Gravedad;
  hipotesisEliminadas: number[];
}

export class SiniestroRegistrado {
  private readonly _personas: PersonaRegistrada[];
  private _hipotesis: HipotesisRegistrada[];
  private _gravedad: Gravedad;
  private readonly cambiadas = new Map<number, { estado: EstadoPersona; dias: number | null }>();
  private readonly quitadas: number[] = [];
  private gravedadCambio = false;

  constructor(
    readonly radicado: string,
    readonly origen: Origen,
    gravedad: Gravedad,
    personas: PersonaRegistrada[],
    hipotesis: HipotesisRegistrada[],
  ) {
    this._gravedad = gravedad;
    this._personas = personas.map((p) => ({ ...p }));
    this._hipotesis = [...hipotesis];
  }

  get gravedad(): Gravedad { return this._gravedad; }

  private exigirModificable(): void {
    if (this.origen === 'HISTORICO') throw problema('VIAL-HIST-01');
  }

  /** Paso 9 del modelo verbal: un herido fallece (o cambia su estado) y la gravedad se recalcula (RN06, RN07). */
  cambiarEstadoPersona(idPersona: number, estado: EstadoPersona, dias: number | null): void {
    this.exigirModificable();
    const persona = this._personas.find((p) => p.id === idPersona);
    if (!persona) throw problema('VIAL-404-01', { recurso: `la persona ${idPersona} en el siniestro ${this.radicado}` });
    const f = validarFallecimiento(estado, dias, 'diasHastaFallecimiento');
    if (f) throw f;
    persona.estado = estado;
    persona.dias = estado === 'FALLECIDO' ? dias : null;
    this.cambiadas.set(idPersona, { estado, dias: persona.dias });
    const nueva = gravedadDesde(this._personas.map((p) => p.estado));
    if (nueva !== this._gravedad) {
      this._gravedad = nueva;
      this.gravedadCambio = true;
    }
  }

  /** RN10: no se puede dejar un siniestro IPAT sin hipótesis. */
  quitarHipotesis(codigoIpat: string): void {
    this.exigirModificable();
    const h = this._hipotesis.find((x) => x.codigoIpat === codigoIpat);
    if (!h) throw problema('VIAL-404-01', { recurso: `la hipótesis ${codigoIpat} en el siniestro ${this.radicado}` });
    if (this._hipotesis.length === 1) throw problema('VIAL-RN10-01');
    this._hipotesis = this._hipotesis.filter((x) => x !== h);
    this.quitadas.push(h.idFactor);
  }

  get cambios(): CambiosPendientes {
    return {
      personas: [...this.cambiadas].map(([id, c]) => ({ id, ...c })),
      ...(this.gravedadCambio ? { gravedad: this._gravedad } : {}),
      hipotesisEliminadas: [...this.quitadas],
    };
  }
}

/** Reglas de eliminación de un siniestro: los históricos no se borran y los IPAT con hijos quedan protegidos. */
export interface InfoEliminacion {
  origen: Origen;
  vehiculos: number;
  personas: number;
  hipotesis: number;
}

export function validarEliminacion(info: InfoEliminacion): void {
  if (info.origen === 'HISTORICO') throw problema('VIAL-HIST-01');
  const partes = [
    info.personas ? `${info.personas} persona${info.personas === 1 ? '' : 's'}` : null,
    info.vehiculos ? `${info.vehiculos} vehículo${info.vehiculos === 1 ? '' : 's'}` : null,
    info.hipotesis ? `${info.hipotesis} hipótesis` : null,
  ].filter((x): x is string => x !== null);
  if (partes.length) throw problema('VIAL-FK-01', { objeto: 'el siniestro', dependientes: partes.join(', ') });
}
