import { problema } from '../../../shared/errors/catalogo.js';
import { Problema } from '../../../shared/errors/problema.js';
import type { TipoIntervencion } from '../../../shared/domain/valores.js';

export interface DatosIntervencion {
  idVia?: number | undefined;
  idBarrio?: number | undefined;
  tipo: TipoIntervencion;
  descripcion: string;
  fechaInicio: string;
  fechaFin?: string | undefined;
  costo?: number | undefined;
}

/**
 * RN12: la intervención se hace sobre una vía O un barrio (no ambos ni ninguno), tiene tipo y fecha de inicio,
 * y no termina antes de empezar. La base las garantiza (ck_historial_un_lugar, historial_intervencion_check);
 * aquí se validan antes para dar el mensaje claro sin ir a la base.
 */
export function validarIntervencion(d: DatosIntervencion): void {
  const errores: Problema[] = [];
  if ((d.idVia === undefined) === (d.idBarrio === undefined)) errores.push(problema('VIAL-RN12-02'));
  if (d.fechaFin !== undefined && d.fechaFin < d.fechaInicio) errores.push(problema('VIAL-RN12-01'));
  if (d.costo !== undefined && d.costo < 0) errores.push(problema('VIAL-RN11-03'));
  if (errores.length) throw Problema.agrupar(errores);
}
