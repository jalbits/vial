import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { permitir } from '../../../shared/auth/autorizacion.js';
import { validar } from '../../../shared/errors/validacion.js';
import type { ConsultarAnalitica } from '../application/casos-de-uso.js';

const esquemaVias = z.object({
  umbral: z.coerce.number().int().min(0).default(50),
  limite: z.coerce.number().int().min(1).max(100).default(20),
});
const esquemaAnio = z.object({ anio: z.coerce.number().int().min(1990).max(2100).optional() });

export function rutasAnalitica(app: FastifyInstance, casos: ConsultarAnalitica): void {
  app.get('/analitica/vias-criticas', { preHandler: permitir('admin', 'analista', 'secretario', 'auditor') }, (req) => {
    const { umbral, limite } = validar(esquemaVias, req.query);
    return casos.viasCriticas(umbral, limite);
  });

  // La ciudadanía no inicia sesión: solo cifras agregadas, sin radicado, dirección, placa ni datos de personas.
  app.get('/estadisticas/publicas', (req) => casos.estadisticasPublicas(validar(esquemaAnio, req.query).anio));
}
