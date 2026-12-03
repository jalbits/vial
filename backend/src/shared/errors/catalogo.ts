import { Problema } from './problema.js';

interface Definicion {
  estado: number;
  titulo: string;
  plantilla: string;
  /** Texto usado cuando falta algún dato de contexto para llenar la plantilla. */
  generico?: string;
  campo?: string;
}

/**
 * Catálogo único de errores de VIAL. Cada fila de la matriz de reglas (sección 2 del informe) tiene aquí
 * su código y su mensaje. Los mensajes dicen qué pasó, por qué (la regla) y cómo corregirlo.
 */
export const CATALOGO = {
  'VIAL-RN01-01': { estado: 409, titulo: 'Radicado duplicado', campo: 'radicado',
    plantilla: 'El radicado {radicado} ya está registrado. Revise el número del formulario o consulte el siniestro existente.',
    generico: 'Ese radicado ya está registrado. Revise el número del formulario o consulte el siniestro existente.' },
  'VIAL-RN02-01': { estado: 422, titulo: 'Registro IPAT incompleto',
    plantilla: 'Un siniestro IPAT debe indicar agente, barrio y vía. Complete: {faltantes}.',
    generico: 'Un siniestro IPAT debe indicar agente, barrio y vía.' },
  'VIAL-RN02-02': { estado: 422, titulo: 'Coordenadas incompletas', campo: 'coordenadas',
    plantilla: 'Ingrese latitud y longitud juntas, o deje ambas vacías.' },
  'VIAL-RN03-01': { estado: 422, titulo: 'Valor fuera del catálogo oficial',
    plantilla: '«{valor}» no es un valor válido para {etiqueta}. Opciones: {opciones}.',
    generico: 'El valor indicado para {etiqueta} no es válido. Opciones: {opciones}.' },
  'VIAL-RN03-02': { estado: 422, titulo: 'Hipótesis inexistente', campo: 'hipotesis',
    plantilla: 'El código de hipótesis {codigo} no existe en el catálogo del IPAT.',
    generico: 'Una de las hipótesis indicadas no existe en el catálogo del IPAT.' },
  'VIAL-RN04-01': { estado: 422, titulo: 'Dato desconocido escrito como texto',
    plantilla: 'Si el dato no se conoce, deje el campo vacío. No escriba «DESCONOCIDO» ni «SIN INFORMACIÓN».' },
  'VIAL-RN05-01': { estado: 422, titulo: 'Fecha futura', campo: 'fecha',
    plantilla: 'La fecha del siniestro no puede ser posterior a hoy ({hoy}).',
    generico: 'La fecha del siniestro no puede ser posterior a hoy.' },
  'VIAL-RN06-01': { estado: 422, titulo: 'Gravedad inconsistente', campo: 'gravedad',
    plantilla: 'La gravedad debe ser «{esperada}», según el estado de las personas registradas.',
    generico: 'La gravedad no coincide con el estado de las personas registradas.' },
  'VIAL-RN07-01': { estado: 422, titulo: 'Fallecimiento fuera de los 30 días', campo: 'diasHastaFallecimiento',
    plantilla: 'Una persona fallecida debe indicar los días hasta el fallecimiento, entre 0 y 30. Si murió después de 30 días no se cuenta como fallecida.' },
  'VIAL-RN07-02': { estado: 422, titulo: 'Días de fallecimiento en una persona no fallecida', campo: 'diasHastaFallecimiento',
    plantilla: 'Solo una persona fallecida lleva días hasta el fallecimiento. Deje ese campo vacío.' },
  'VIAL-RN08-01': { estado: 422, titulo: 'Peatón con vehículo', campo: 'vehiculoRef',
    plantilla: 'Un peatón no ocupa vehículo. Quite el vehículo o cambie el rol.' },
  'VIAL-RN08-02': { estado: 422, titulo: 'Ocupante sin vehículo', campo: 'vehiculoRef',
    plantilla: 'El {rol} debe ir en un vehículo de este siniestro.',
    generico: 'Esta persona debe ir en un vehículo de este siniestro.' },
  'VIAL-RN08-03': { estado: 422, titulo: 'Vehículo de otro siniestro', campo: 'vehiculoRef',
    plantilla: 'El vehículo elegido pertenece a otro siniestro. Seleccione uno de este radicado.' },
  'VIAL-RN09-01': { estado: 409, titulo: 'Segundo conductor en un vehículo', campo: 'rol',
    plantilla: 'El vehículo {vehiculo} ya tiene un conductor registrado. Registre a esta persona como acompañante o pasajero.',
    generico: 'El vehículo ya tiene un conductor registrado. Registre a esta persona como acompañante o pasajero.' },
  'VIAL-RN10-01': { estado: 422, titulo: 'Siniestro sin hipótesis', campo: 'hipotesis',
    plantilla: 'Registre al menos una hipótesis del siniestro (IPAT, campo 11).' },
  'VIAL-RN11-01': { estado: 422, titulo: 'Edad fuera de rango', campo: 'edad',
    plantilla: 'La edad debe estar entre 0 y 120 años.' },
  'VIAL-RN11-02': { estado: 422, titulo: 'Límite de velocidad fuera de rango', campo: 'limiteVelocidadKmh',
    plantilla: 'El límite de velocidad debe estar entre 10 y 120 km/h.' },
  'VIAL-RN11-03': { estado: 422, titulo: 'Costo negativo', campo: 'costo',
    plantilla: 'El costo no puede ser negativo.' },
  'VIAL-RN12-01': { estado: 422, titulo: 'Fecha de fin anterior al inicio', campo: 'fechaFin',
    plantilla: 'La fecha de fin no puede ser anterior a la de inicio.' },
  'VIAL-RN12-02': { estado: 422, titulo: 'Lugar de la intervención', campo: 'lugar',
    plantilla: 'Indique la vía o el barrio donde se interviene, no ambos ni ninguno.' },
  'VIAL-DATO-01': { estado: 422, titulo: 'Valor fuera de rango',
    plantilla: '{detalle}', generico: 'Un valor está fuera del rango permitido.' },
  'VIAL-REF-01': { estado: 422, titulo: 'Referencia inexistente',
    plantilla: 'El {entidad} indicado no existe.', generico: 'Uno de los registros referenciados no existe.' },
  'VIAL-FK-01': { estado: 409, titulo: 'Registro con datos asociados',
    plantilla: 'No se puede eliminar {objeto}: tiene {dependientes} asociados. Puede consultarlo, pero no borrarlo.',
    generico: 'No se puede eliminar el registro: tiene datos asociados. Puede consultarlo, pero no borrarlo.' },
  'VIAL-OBLIG-01': { estado: 422, titulo: 'Dato obligatorio',
    plantilla: 'El campo {campo} es obligatorio.', generico: 'Falta un dato obligatorio.' },
  'VIAL-LONG-01': { estado: 422, titulo: 'Texto demasiado largo',
    plantilla: 'El texto de {campo} es demasiado largo.', generico: 'Un texto supera la longitud máxima permitida.' },
  'VIAL-DUP-01': { estado: 409, titulo: 'Registro duplicado',
    plantilla: 'Ya existe un registro con ese valor ({detalle}).', generico: 'Ya existe un registro con ese valor.' },
  'VIAL-HIST-01': { estado: 409, titulo: 'Registro histórico protegido',
    plantilla: 'Los registros históricos migrados desde la hoja de cálculo no se modifican ni se eliminan.' },
  'VIAL-PERM-01': { estado: 403, titulo: 'Sin permiso',
    plantilla: 'Su rol ({rol}) no tiene permiso para esta operación.', generico: 'Su rol no tiene permiso para esta operación.' },
  'VIAL-AUTH-01': { estado: 401, titulo: 'Sesión requerida',
    plantilla: 'Debe iniciar sesión para usar este recurso.' },
  'VIAL-AUTH-02': { estado: 401, titulo: 'Credenciales incorrectas',
    plantilla: 'Usuario o clave incorrectos.' },
  'VIAL-404-01': { estado: 404, titulo: 'No encontrado',
    plantilla: 'No se encontró {recurso}.', generico: 'No se encontró el recurso solicitado.' },
  'VIAL-VAL-01': { estado: 400, titulo: 'Solicitud mal formada',
    plantilla: 'La solicitud tiene errores de formato. Corrija los campos indicados.' },
  'VIAL-INT-01': { estado: 500, titulo: 'Error interno',
    plantilla: 'Ocurrió un error interno. Intente de nuevo; si persiste, avise al administrador.' },
} as const satisfies Record<string, Definicion>;

export type CodigoError = keyof typeof CATALOGO;
export type Contexto = Record<string, string | number | undefined>;

function llenar(plantilla: string, ctx: Contexto): string | null {
  let faltante = false;
  const texto = plantilla.replace(/\{(\w+)\}/g, (_, clave: string) => {
    const v = ctx[clave];
    if (v === undefined || v === '') { faltante = true; return ''; }
    return String(v);
  });
  return faltante ? null : texto;
}

/** Crea el Problema del catálogo. `mensaje` fuerza un texto (lo usa el traductor de la base de datos). */
export function problema(codigo: CodigoError, ctx: Contexto = {}, opciones: { campo?: string; mensaje?: string } = {}): Problema {
  const def: Definicion = CATALOGO[codigo];
  const detalle = opciones.mensaje
    ?? llenar(def.plantilla, ctx)
    ?? (def.generico ? (llenar(def.generico, ctx) ?? def.generico.replace(/\{\w+\}/g, '').replace(/\s+/g, ' ')) : def.plantilla.replace(/\{\w+\}/g, '').replace(/\s+/g, ' '));
  const campo = opciones.campo ?? def.campo;
  return new Problema(codigo, def.estado, def.titulo, detalle, campo ? [{ campo, codigo, mensaje: detalle }] : []);
}
