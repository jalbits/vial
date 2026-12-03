import type { ZodType, core } from 'zod';
import { problema, type CodigoError } from './catalogo.js';
import { Problema, type ErrorCampo } from './problema.js';

type Issue = core.$ZodIssue;

const ETIQUETAS: Record<string, string> = {
  clase: 'la clase de siniestro', diseno: 'el diseño del lugar', gravedad: 'la gravedad', origen: 'el origen del registro',
  claseVehiculo: 'la clase de vehículo', servicio: 'el servicio del vehículo', rol: 'el rol de la persona', sexo: 'el sexo',
  estado: 'el estado de la persona', tipoVia: 'el tipo de vía', tipo: 'el tipo de intervención',
};

const DETALLE_DATO: Record<string, string> = {
  latitud: 'La latitud debe estar entre -90 y 90.',
  longitud: 'La longitud debe estar entre -180 y 180.',
};

/** Los refinamientos de Zod marcan el código VIAL en `params.codigo` para producir el mensaje del catálogo. */
function aErrorCampo(i: Issue): ErrorCampo {
  const campo = i.path.map(String).join('.');
  // Los refinamientos usan como mensaje el código VIAL (p. ej. 'VIAL-RN04-01') para tomar el texto del catálogo.
  const codigo = (i as { params?: { codigo?: string } }).params?.codigo ?? (/^VIAL-[A-Z0-9-]+$/.test(i.message) ? i.message : undefined);
  if (codigo) {
    const detalleRango = DETALLE_DATO[campo.split('.').pop() ?? ''];
    const p = problema(codigo as CodigoError, { detalle: detalleRango, campo: campo.split('.').pop() }, { campo });
    return { campo, codigo, mensaje: p.detalle };
  }
  if (i.code === 'invalid_value' && Array.isArray((i as { values?: unknown[] }).values)) {
    const ultimo = campo.split('.').pop() ?? campo;
    const opciones = ((i as { values: unknown[] }).values).map(String).join(', ');
    const p = problema('VIAL-RN03-01', { etiqueta: ETIQUETAS[ultimo] ?? `el campo ${ultimo}`, opciones }, { campo });
    return { campo, codigo: 'VIAL-RN03-01', mensaje: p.detalle };
  }
  if (i.code === 'invalid_type' && /received undefined|expected .*received undefined/i.test(i.message)) {
    return { campo, codigo: 'VIAL-OBLIG-01', mensaje: `El campo ${campo.split('.').pop()} es obligatorio.` };
  }
  return { campo, codigo: 'VIAL-VAL-01', mensaje: i.message };
}

/** Convierte los problemas de Zod en un Problema de VIAL (400 si es de formato, 422 si son reglas). */
export function problemaDesdeZod(issues: Issue[]): Problema {
  const errores = issues.map(aErrorCampo);
  const codigos = new Set(errores.map((e) => e.codigo));
  if (errores.length === 1) {
    const e = errores[0]!;
    const base = e.codigo in { 'VIAL-VAL-01': 1, 'VIAL-OBLIG-01': 1 } ? 'VIAL-VAL-01' : (e.codigo as CodigoError);
    const p = problema(base, {}, { campo: e.campo, mensaje: e.mensaje });
    return new Problema(p.codigo, base === 'VIAL-VAL-01' ? 400 : p.estado, p.titulo, e.mensaje, [e]);
  }
  const soloFormato = [...codigos].every((c) => c === 'VIAL-VAL-01' || c === 'VIAL-OBLIG-01');
  const p = problema('VIAL-VAL-01');
  return new Problema(soloFormato ? 'VIAL-VAL-01' : 'VIAL-VAL-02', soloFormato ? 400 : 422,
    soloFormato ? p.titulo : 'La solicitud incumple varias reglas',
    soloFormato ? p.detalle : 'La solicitud incumple varias reglas de negocio. Corrija los campos indicados.', errores);
}

export function validar<T>(esquema: ZodType<T>, datos: unknown): T {
  const r = esquema.safeParse(datos);
  if (!r.success) throw problemaDesdeZod(r.error.issues);
  return r.data;
}
