import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { problema } from './catalogo.js';
import { Problema } from './problema.js';
import { traducirErrorBd } from './traductor-bd.js';

export function aProblema(error: unknown, log?: { error: (...a: unknown[]) => void }): Problema {
  if (error instanceof Problema) return error;
  const traducido = traducirErrorBd(error);
  if (traducido) return traducido;

  const fe = error as FastifyError;
  if (typeof fe?.code === 'string' && fe.code.startsWith('FST_JWT')) return problema('VIAL-AUTH-01');
  if (fe?.statusCode === 400 || fe?.code === 'FST_ERR_CTP_INVALID_JSON_BODY' || fe?.code === 'FST_ERR_CTP_EMPTY_JSON_BODY') {
    return problema('VIAL-VAL-01', {}, { mensaje: 'El cuerpo de la solicitud no es un JSON válido.' });
  }
  log?.error({ err: error }, 'Error no controlado');
  return problema('VIAL-INT-01');
}

/** Cuerpo de error según RFC 9457 (Problem Details for HTTP APIs), con código VIAL y errores por campo. */
export function cuerpoProblema(p: Problema, instancia: string) {
  return {
    type: `urn:vial:error:${p.codigo}`,
    title: p.titulo,
    status: p.estado,
    detail: p.detalle,
    code: p.codigo,
    errors: p.errores,
    instance: instancia,
  };
}

export function registrarManejadorErrores(app: FastifyInstance): void {
  app.setErrorHandler((error: unknown, req: FastifyRequest, reply: FastifyReply) => {
    const p = aProblema(error, req.log);
    return reply.status(p.estado).type('application/problem+json').send(cuerpoProblema(p, req.url));
  });
  app.setNotFoundHandler((req, reply) => {
    const p = problema('VIAL-404-01', { recurso: `la ruta ${req.method} ${req.url.split('?')[0]}` });
    return reply.status(404).type('application/problem+json').send(cuerpoProblema(p, req.url));
  });
}
