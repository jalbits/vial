/** Un error asociado a un campo concreto del formulario. */
export interface ErrorCampo {
  campo: string;
  codigo: string;
  mensaje: string;
}

/**
 * Error de negocio con código estable (VIAL-RNxx-yy). Se serializa como Problem Details (RFC 9457).
 * `detalle` es el mensaje que ve la persona usuaria: nunca incluye SQL ni nombres de restricciones.
 */
export class Problema extends Error {
  constructor(
    readonly codigo: string,
    readonly estado: number,
    readonly titulo: string,
    readonly detalle: string,
    readonly errores: ErrorCampo[] = [],
  ) {
    super(detalle);
    this.name = 'Problema';
  }

  /** Une varios problemas: si hay uno solo se conserva; si hay varios, se agrupan en VIAL-VAL-02. */
  static agrupar(lista: Problema[]): Problema {
    if (lista.length === 1) return lista[0]!;
    const errores = lista.flatMap((p) => (p.errores.length ? p.errores : [{ campo: '', codigo: p.codigo, mensaje: p.detalle }]));
    return new Problema('VIAL-VAL-02', 422, 'La solicitud incumple varias reglas', 'La solicitud incumple varias reglas de negocio. Corrija los campos indicados.', errores);
  }
}
