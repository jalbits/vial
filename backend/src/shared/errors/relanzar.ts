import { traducirErrorBd, type OpcionesTraduccion } from './traductor-bd.js';

/** Para los repositorios: si el error es de la base de datos lo convierte en Problema; si no, lo deja pasar. */
export function relanzarTraducido(e: unknown, ctx: OpcionesTraduccion = {}): never {
  throw traducirErrorBd(e, ctx) ?? e;
}
