import type { FastifyInstance } from 'fastify';
import { permitir } from '../../../shared/auth/autorizacion.js';
import { validar } from '../../../shared/errors/validacion.js';
import type {
  ActualizarEstadoPersona, ConsultarSiniestros, EliminarHipotesis, EliminarSiniestro, RegistrarSiniestro,
} from '../application/casos-de-uso.js';
import { esquemaCodigoIpat, esquemaEstadoPersona, esquemaFiltros, esquemaIdPersona, esquemaRadicado, esquemaRegistrarSiniestro } from './esquemas.js';

export interface CasosSiniestros {
  registrar: RegistrarSiniestro;
  consultar: ConsultarSiniestros;
  actualizarEstado: ActualizarEstadoPersona;
  eliminarHipotesis: EliminarHipotesis;
  eliminar: EliminarSiniestro;
}

/** Permisos según la matriz de la entrega 6: la auxiliar registra y actualiza, no borra; el secretario no ve personas. */
export function rutasSiniestros(app: FastifyInstance, casos: CasosSiniestros): void {
  app.post('/siniestros', { preHandler: permitir('admin', 'auxiliar') }, async (req, reply) => {
    const datos = validar(esquemaRegistrarSiniestro, req.body);
    const creado = await casos.registrar.ejecutar(datos);
    return reply.status(201).header('Location', `/siniestros/${encodeURIComponent(creado.radicado)}`).send(creado);
  });

  app.get('/siniestros', { preHandler: permitir('admin', 'auxiliar', 'analista', 'secretario', 'auditor') }, async (req) => {
    const { pagina, porPagina, ...filtros } = validar(esquemaFiltros, req.query) as { pagina: number; porPagina: number } & Record<string, never>;
    return casos.consultar.listar(filtros, { pagina, porPagina });
  });

  app.get('/siniestros/:radicado', { preHandler: permitir('admin', 'auxiliar', 'analista', 'auditor') }, async (req) => {
    const { radicado } = req.params as { radicado: string };
    return casos.consultar.obtener(validar(esquemaRadicado, radicado));
  });

  app.patch('/siniestros/:radicado/personas/:idPersona/estado', { preHandler: permitir('admin', 'auxiliar') }, async (req) => {
    const p = req.params as { radicado: string; idPersona: string };
    const radicado = validar(esquemaRadicado, p.radicado);
    const idPersona = validar(esquemaIdPersona, p.idPersona);
    const cuerpo = validar(esquemaEstadoPersona, req.body);
    return casos.actualizarEstado.ejecutar(radicado, idPersona, cuerpo.estado, cuerpo.diasHastaFallecimiento ?? null);
  });

  app.delete('/siniestros/:radicado/hipotesis/:codigoIpat', { preHandler: permitir('admin') }, async (req, reply) => {
    const p = req.params as { radicado: string; codigoIpat: string };
    await casos.eliminarHipotesis.ejecutar(validar(esquemaRadicado, p.radicado), validar(esquemaCodigoIpat, p.codigoIpat));
    return reply.status(204).send();
  });

  app.delete('/siniestros/:radicado', { preHandler: permitir('admin') }, async (req, reply) => {
    const { radicado } = req.params as { radicado: string };
    await casos.eliminar.ejecutar(validar(esquemaRadicado, radicado));
    return reply.status(204).send();
  });
}
