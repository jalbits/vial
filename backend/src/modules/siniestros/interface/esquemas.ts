import { z } from 'zod';
import {
  CLASES_SINIESTRO, CLASES_VEHICULO, DISENOS, ESTADOS_PERSONA, GRAVEDADES, ORIGENES, ROLES_PERSONA, SERVICIOS, SEXOS,
  EDAD_MAX, EDAD_MIN,
} from '../../../shared/domain/valores.js';
import { enteroEnRango, fechaIso, horaHHMM, nullishAUndefined, numeroEnRango, textoOpcional } from '../../../shared/validacion/comunes.js';

/**
 * Primera línea de defensa: forma y catálogos del cuerpo (RN03, RN04, RN11). Los mismos valores se ofrecen
 * como listas cerradas en la interfaz. Las reglas entre entidades viven en el dominio y la base las garantiza.
 */
const vehiculo = z.strictObject({
  ref: z.string().trim().min(1, 'VIAL-OBLIG-01').max(30, 'VIAL-LONG-01'),
  claseVehiculo: z.enum(CLASES_VEHICULO),
  placa: z.preprocess((v) => (typeof v === 'string' ? (v.trim() === '' ? undefined : v.trim().toUpperCase()) : v ?? undefined), z.string().max(10, 'VIAL-LONG-01').optional()),
  servicio: nullishAUndefined(z.enum(SERVICIOS)),
  seDioALaFuga: z.boolean().default(false),
});

const persona = z.strictObject({
  vehiculoRef: nullishAUndefined(z.string().trim().min(1)),
  rol: z.enum(ROLES_PERSONA),
  edad: nullishAUndefined(enteroEnRango(EDAD_MIN, EDAD_MAX, 'VIAL-RN11-01')),
  sexo: nullishAUndefined(z.enum(SEXOS)),
  usabaProteccion: nullishAUndefined(z.boolean()),
  estado: z.enum(ESTADOS_PERSONA),
  diasHastaFallecimiento: nullishAUndefined(z.number('Debe ser un número.').int('Debe ser un número entero.')),
});

export const esquemaRegistrarSiniestro = z.strictObject({
  radicado: z.string().trim().min(1, 'VIAL-OBLIG-01').max(20, 'VIAL-LONG-01'),
  fecha: fechaIso,
  hora: nullishAUndefined(horaHHMM),
  direccion: textoOpcional(150),
  latitud: nullishAUndefined(numeroEnRango(-90, 90, 'VIAL-DATO-01')),
  longitud: nullishAUndefined(numeroEnRango(-180, 180, 'VIAL-DATO-01')),
  clase: nullishAUndefined(z.enum(CLASES_SINIESTRO)),
  diseno: nullishAUndefined(z.enum(DISENOS)),
  gravedad: nullishAUndefined(z.enum(GRAVEDADES)),
  idBarrio: nullishAUndefined(z.number().int().positive()),
  idVia: nullishAUndefined(z.number().int().positive()),
  idAgente: nullishAUndefined(z.number().int().positive()),
  vehiculos: z.array(vehiculo).default([]),
  personas: z.array(persona).default([]),
  hipotesis: z.array(z.string().regex(/^\d{3}$/, 'El código de hipótesis debe tener 3 dígitos.')).default([]),
});

export const esquemaEstadoPersona = z.strictObject({
  estado: z.enum(ESTADOS_PERSONA),
  diasHastaFallecimiento: nullishAUndefined(z.number('Debe ser un número.').int('Debe ser un número entero.')),
});

const sinVacios = (v: unknown) =>
  v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== '')) : v;

export const esquemaFiltros = z.preprocess(sinVacios, z.object({
  desde: fechaIso.optional(),
  hasta: fechaIso.optional(),
  idBarrio: z.coerce.number().int().positive().optional(),
  idVia: z.coerce.number().int().positive().optional(),
  gravedad: z.enum(GRAVEDADES).optional(),
  clase: z.enum(CLASES_SINIESTRO).optional(),
  origen: z.enum(ORIGENES).optional(),
  radicado: z.string().trim().max(20).optional(),
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(100).default(20),
}));

export const esquemaRadicado = z.string().trim().min(1).max(20);
export const esquemaIdPersona = z.coerce.number().int().positive();
export const esquemaCodigoIpat = z.string().regex(/^\d{3}$/);
