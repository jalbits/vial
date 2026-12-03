import type { FastifyReply, FastifyRequest } from 'fastify';
import { problema } from '../errors/catalogo.js';
import { NOMBRE_ROL, type Rol } from './roles.js';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { sub: string; rol: Rol };
    user: { sub: string; rol: Rol };
  }
}

/**
 * Verifica sesión y rol antes de ejecutar la ruta. Sin token → 401 (VIAL-AUTH-01); rol no permitido → 403 (VIAL-PERM-01).
 * Los permisos replican la matriz de privilegios de la entrega 6 (VIAL-DCL.sql).
 */
export function permitir(...roles: Rol[]) {
  return async (req: FastifyRequest, _reply: FastifyReply) => {
    try {
      await req.jwtVerify();
    } catch {
      throw problema('VIAL-AUTH-01');
    }
    if (!roles.includes(req.user.rol)) {
      throw problema('VIAL-PERM-01', { rol: NOMBRE_ROL[req.user.rol] });
    }
  };
}
