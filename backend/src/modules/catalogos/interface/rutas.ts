import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { permitir } from '../../../shared/auth/autorizacion.js';
import { TIPOS_VIA, VELOCIDAD_MAX, VELOCIDAD_MIN } from '../../../shared/domain/valores.js';
import { validar } from '../../../shared/errors/validacion.js';
import { enteroEnRango, idEntero, nullishAUndefined, textoObligatorio } from '../../../shared/validacion/comunes.js';
import type { ConsultarCatalogos, CrearCatalogo, EliminarCatalogo } from '../application/casos-de-uso.js';

const esquemaBarrio = z.strictObject({ nombre: textoObligatorio(60) });
const esquemaVia = z.strictObject({
  nombre: textoObligatorio(80),
  tipoVia: nullishAUndefined(z.enum(TIPOS_VIA)),
  limiteVelocidadKmh: nullishAUndefined(enteroEnRango(VELOCIDAD_MIN, VELOCIDAD_MAX, 'VIAL-RN11-02')),
});

export interface CasosCatalogos { consultar: ConsultarCatalogos; crear: CrearCatalogo; eliminar: EliminarCatalogo }

export function rutasCatalogos(app: FastifyInstance, casos: CasosCatalogos): void {
  const lectores = permitir('admin', 'auxiliar', 'analista', 'secretario', 'auditor');
  app.get('/catalogos/barrios', { preHandler: lectores }, () => casos.consultar.barrios());
  app.get('/catalogos/vias', { preHandler: lectores }, () => casos.consultar.vias());
  app.get('/catalogos/agentes', { preHandler: lectores }, () => casos.consultar.agentes());
  app.get('/catalogos/factores', { preHandler: lectores }, () => casos.consultar.factores());

  app.post('/catalogos/barrios', { preHandler: permitir('admin') }, async (req, reply) =>
    reply.status(201).send(await casos.crear.barrio(validar(esquemaBarrio, req.body).nombre)));
  app.post('/catalogos/vias', { preHandler: permitir('admin') }, async (req, reply) =>
    reply.status(201).send(await casos.crear.via(validar(esquemaVia, req.body))));

  app.delete('/catalogos/barrios/:id', { preHandler: permitir('admin') }, async (req, reply) => {
    await casos.eliminar.barrio(validar(idEntero, (req.params as { id: string }).id));
    return reply.status(204).send();
  });
  app.delete('/catalogos/vias/:id', { preHandler: permitir('admin') }, async (req, reply) => {
    await casos.eliminar.via(validar(idEntero, (req.params as { id: string }).id));
    return reply.status(204).send();
  });
}
