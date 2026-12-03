import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import Fastify, { type FastifyInstance } from 'fastify';
import type { Contenedor } from './contenedor.js';
import { rutasAnalitica } from './modules/analitica/interface/rutas.js';
import { rutasAuth } from './modules/auth/interface/rutas.js';
import { rutasCatalogos } from './modules/catalogos/interface/rutas.js';
import { rutasIntervenciones } from './modules/intervenciones/interface/rutas.js';
import { rutasSiniestros } from './modules/siniestros/interface/rutas.js';
import { registrarManejadorErrores } from './shared/errors/manejador.js';

export interface OpcionesApp {
  jwtSecret: string;
  corsOrigin: string;
  logger?: boolean;
}

export async function construirApp(contenedor: Contenedor, opciones: OpcionesApp): Promise<FastifyInstance> {
  const app = Fastify({ logger: opciones.logger ?? false });
  await app.register(cors, { origin: opciones.corsOrigin, methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'] });
  await app.register(jwt, { secret: opciones.jwtSecret });
  registrarManejadorErrores(app);

  app.get('/salud', () => ({ estado: 'ok' }));
  rutasAuth(app);
  rutasSiniestros(app, contenedor.siniestros);
  rutasCatalogos(app, contenedor.catalogos);
  rutasIntervenciones(app, contenedor.intervenciones);
  rutasAnalitica(app, contenedor.analitica);
  return app;
}
