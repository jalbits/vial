import * as V from '../domain/valores.js';
import { problema, type Contexto } from './catalogo.js';
import type { Problema } from './problema.js';

/**
 * Traductor de errores de PostgreSQL → Problema de VIAL.
 *
 * Tercera línea de defensa: la interfaz previene, la API valida y la base garantiza. Si la base rechaza algo
 * que las dos primeras no atraparon, aquí se convierte en el MISMO mensaje que habría dado la API.
 * La clave es el NOMBRE DE LA RESTRICCIÓN (estable y probado en la entrega 8), no el texto del motor,
 * para no depender del idioma del servidor.
 */

type Fabrica = (ctx: Contexto) => Problema;

const lista = (valores: readonly string[]) => valores.join(', ');

function catalogo(campo: string, etiqueta: string, opciones: readonly string[]): Fabrica {
  return (ctx) => problema('VIAL-RN03-01', { etiqueta, opciones: lista(opciones), valor: ctx.valor }, { campo });
}
const referencia = (campo: string, entidad: string): Fabrica => () => problema('VIAL-REF-01', { entidad }, { campo });
const duplicado = (campo: string, detalle: string): Fabrica => () => problema('VIAL-DUP-01', { detalle }, { campo });

export const REGLAS: Record<string, Fabrica> = {
  // RN01
  siniestro_pkey: (ctx) => problema('VIAL-RN01-01', { radicado: ctx.radicado }),
  // RN02
  ck_registro_ipat_completo: () => problema('VIAL-RN02-01'),
  ck_coordenadas_completas: () => problema('VIAL-RN02-02'),
  // RN03: códigos oficiales
  siniestro_clase_check: catalogo('clase', 'la clase de siniestro', V.CLASES_SINIESTRO),
  siniestro_gravedad_check: catalogo('gravedad', 'la gravedad', V.GRAVEDADES),
  siniestro_diseno_check: catalogo('diseno', 'el diseño del lugar', V.DISENOS),
  siniestro_origen_registro_check: catalogo('origen', 'el origen del registro', V.ORIGENES),
  vehiculo_clase_vehiculo_check: catalogo('claseVehiculo', 'la clase de vehículo', V.CLASES_VEHICULO),
  vehiculo_servicio_check: catalogo('servicio', 'el servicio del vehículo', V.SERVICIOS),
  persona_rol_check: catalogo('rol', 'el rol de la persona', V.ROLES_PERSONA),
  persona_sexo_check: catalogo('sexo', 'el sexo', V.SEXOS),
  persona_estado_check: catalogo('estado', 'el estado de la persona', V.ESTADOS_PERSONA),
  agente_entidad_check: catalogo('entidad', 'la entidad del agente', V.ENTIDADES_AGENTE),
  via_tipo_via_check: catalogo('tipoVia', 'el tipo de vía', V.TIPOS_VIA),
  historial_intervencion_tipo_check: catalogo('tipo', 'el tipo de intervención', V.TIPOS_INTERVENCION),
  factor_categoria_check: () => problema('VIAL-RN03-01', { etiqueta: 'la categoría del factor', opciones: 'las categorías oficiales del IPAT' }, { campo: 'categoria' }),
  hipotesis_id_factor_fkey: (ctx) => problema('VIAL-RN03-02', { codigo: ctx.codigo }),
  // RN04
  barrio_nombre_check: () => problema('VIAL-RN04-01', {}, { campo: 'nombre' }),
  via_nombre_check: () => problema('VIAL-RN04-01', {}, { campo: 'nombre' }),
  siniestro_direccion_check: () => problema('VIAL-RN04-01', {}, { campo: 'direccion' }),
  // RN05
  siniestro_fecha_check: (ctx) => problema('VIAL-RN05-01', { hoy: ctx.hoy }),
  // RN07
  ck_fallecido_30_dias: () => problema('VIAL-RN07-01', {}, {
    mensaje: 'Revise el estado y los días hasta el fallecimiento: una persona fallecida debe indicar entre 0 y 30 días; en las demás, ese campo va vacío.' }),
  // RN08
  ck_peaton_sin_vehiculo: () => problema('VIAL-RN08-01', {}, {
    mensaje: 'Un peatón no ocupa vehículo; el conductor, el acompañante y el pasajero deben ir en un vehículo del siniestro.' }),
  fk_persona_vehiculo_mismo_siniestro: () => problema('VIAL-RN08-03'),
  // RN09
  uq_un_conductor_por_vehiculo: () => problema('VIAL-RN09-01'),
  // RN11
  persona_edad_check: () => problema('VIAL-RN11-01'),
  via_limite_velocidad_kmh_check: () => problema('VIAL-RN11-02'),
  historial_intervencion_costo_check: () => problema('VIAL-RN11-03'),
  siniestro_latitud_check: () => problema('VIAL-DATO-01', { detalle: 'La latitud debe estar entre -90 y 90.' }, { campo: 'latitud' }),
  siniestro_longitud_check: () => problema('VIAL-DATO-01', { detalle: 'La longitud debe estar entre -180 y 180.' }, { campo: 'longitud' }),
  // RN12
  historial_intervencion_check: () => problema('VIAL-RN12-01'),
  ck_historial_un_lugar: () => problema('VIAL-RN12-02'),
  // Llaves foráneas al insertar o actualizar (el borrado lo traduce el repositorio con VIAL-FK-01)
  siniestro_id_agente_fkey: referencia('idAgente', 'agente'),
  siniestro_id_barrio_fkey: referencia('idBarrio', 'barrio'),
  siniestro_id_via_fkey: referencia('idVia', 'vía'),
  hipotesis_radicado_fkey: referencia('radicado', 'siniestro'),
  persona_radicado_fkey: referencia('radicado', 'siniestro'),
  vehiculo_radicado_fkey: referencia('radicado', 'siniestro'),
  historial_intervencion_id_via_fkey: referencia('idVia', 'vía'),
  historial_intervencion_id_barrio_fkey: referencia('idBarrio', 'barrio'),
  // Unicidad de catálogos y claves
  barrio_nombre_key: duplicado('nombre', 'nombre de barrio'),
  via_nombre_key: duplicado('nombre', 'nombre de vía'),
  agente_codigo_agente_key: duplicado('codigoAgente', 'código de agente'),
  factor_codigo_ipat_key: duplicado('codigoIpat', 'código IPAT'),
  uq_vehiculo_id_radicado: duplicado('vehiculo', 'vehículo del siniestro'),
  hipotesis_pkey: duplicado('hipotesis', 'hipótesis repetida en el siniestro'),
  agente_pkey: duplicado('id', 'identificador'),
  barrio_pkey: duplicado('id', 'identificador'),
  factor_pkey: duplicado('id', 'identificador'),
  historial_intervencion_pkey: duplicado('id', 'identificador'),
  persona_pkey: duplicado('id', 'identificador'),
  vehiculo_pkey: duplicado('id', 'identificador'),
  via_pkey: duplicado('id', 'identificador'),
};

export const RESTRICCIONES_MAPEADAS = Object.keys(REGLAS);

interface Causa {
  sqlstate?: string;
  constraint?: string;
  texto: string;
  columna?: string;
}

function leerCausa(e: unknown): Causa | null {
  const err = e as { code?: string; meta?: { driverAdapterError?: { cause?: Record<string, unknown> } } } | null;
  const cause = err?.meta?.driverAdapterError?.cause;
  if (!cause) return null;
  const constraint = (cause.constraint as { index?: string } | undefined)?.index;
  const texto = [cause.originalMessage, cause.message, cause.detail].filter((x) => typeof x === 'string').join(' | ');
  const sqlstate = (cause.originalCode ?? cause.code) as string | undefined;
  const columna = typeof cause.column === 'string' ? cause.column : undefined;
  return { sqlstate, constraint, texto, columna };
}

/** Busca el nombre de restricción en el texto SIN depender del idioma del servidor. */
function buscarRestriccion(c: Causa): string | undefined {
  if (c.constraint && REGLAS[c.constraint]) return c.constraint;
  const candidatos = RESTRICCIONES_MAPEADAS.filter((n) => c.texto.includes(n));
  if (candidatos.length) return candidatos.sort((a, b) => b.length - a.length)[0];
  return c.constraint;
}

export interface OpcionesTraduccion extends Contexto {
  /** 'eliminar' cuando el error viene de un DELETE: una llave foránea significa "tiene datos asociados". */
  operacion?: 'eliminar';
  objeto?: string;
  dependientes?: string;
}

/** Devuelve el Problema equivalente, o null si el error no es de la base de datos. */
export function traducirErrorBd(e: unknown, ctx: OpcionesTraduccion = {}): Problema | null {
  const codigoPrisma = (e as { code?: string } | null)?.code;
  if (codigoPrisma === 'P2025') return problema('VIAL-404-01', { recurso: ctx.objeto ?? '' });

  const c = leerCausa(e);
  if (!c) return null;

  if (c.sqlstate === '23503' && ctx.operacion === 'eliminar') {
    return problema('VIAL-FK-01', { objeto: ctx.objeto, dependientes: ctx.dependientes });
  }
  const nombre = buscarRestriccion(c);
  const fabrica = nombre ? REGLAS[nombre] : undefined;
  if (fabrica) return fabrica(ctx);

  switch (c.sqlstate) {
    case '23505': return problema('VIAL-DUP-01');
    case '23503': return problema('VIAL-REF-01');
    case '23502': return problema('VIAL-OBLIG-01', { campo: c.columna });
    case '22001': return problema('VIAL-LONG-01');
    default: return null;
  }
}
