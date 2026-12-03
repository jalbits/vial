import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { permitir } from '../../../shared/auth/autorizacion.js';
import { TIPOS_INTERVENCION } from '../../../shared/domain/valores.js';
import { validar } from '../../../shared/errors/validacion.js';
import { fechaIso, idEntero, nullishAUndefined, numeroEnRango, textoObligatorio } from '../../../shared/validacion/comunes.js';
import type { GestionarIntervenciones } from '../application/casos-de-uso.js';

const costo = numeroEnRango(0, 999_999_999_999, 'VIAL-RN11-03');

const esquemaCrear = z.strictObject({
  idVia: nullishAUndefined(z.number().int().positive()),
  idBarrio: nullishAUndefined(z.number().int().positive()),
  tipo: z.enum(TIPOS_INTERVENCION),
  descripcion: textoObligatorio(200),
  fechaInicio: fechaIso,
  fechaFin: nullishAUndefined(fechaIso),
  costo: nullishAUndefined(costo),
});

// En la actualización, null en fechaFin o costo significa "dejarlo vacío"
const esquemaActualizar = z.strictObject({
  tipo: nullishAUndefined(z.enum(TIPOS_INTERVENCION)),
  descripcion: nullishAUndefined(textoObligatorio(200)),
  fechaInicio: nullishAUndefined(fechaIso),
  fechaFin: z.union([fechaIso, z.null()]).optional(),
  costo: z.union([costo, z.null()]).optional(),
});

const esquemaFiltros = z.object({
  idVia: z.coerce.number().int().positive().optional(),
  idBarrio: z.coerce.number().int().positive().optional(),
  tipo: z.enum(TIPOS_INTERVENCION).optional(),
});

/** Permisos de la entrega 6: el secretario decide y registra; el administrador además borra; analista y auditor consultan. */
export function rutasIntervenciones(app: FastifyInstance, casos: GestionarIntervenciones): void {
  app.post('/intervenciones', { preHandler: permitir('admin', 'secretario') }, async (req, reply) =>
    reply.status(201).send(await casos.crear(validar(esquemaCrear, req.body))));

  app.get('/intervenciones', { preHandler: permitir('admin', 'secretario', 'analista', 'auditor') }, (req) =>
    casos.listar(validar(esquemaFiltros, req.query)));

  app.get('/intervenciones/:id', { preHandler: permitir('admin', 'secretario', 'analista', 'auditor') }, (req) =>
    casos.obtener(validar(idEntero, (req.params as { id: string }).id)));

  app.patch('/intervenciones/:id', { preHandler: permitir('admin', 'secretario') }, (req) =>
    casos.actualizar(validar(idEntero, (req.params as { id: string }).id), validar(esquemaActualizar, req.body)));

  app.delete('/intervenciones/:id', { preHandler: permitir('admin') }, async (req, reply) => {
    await casos.eliminar(validar(idEntero, (req.params as { id: string }).id));
    return reply.status(204).send();
  });
}
