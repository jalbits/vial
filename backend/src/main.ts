import { crearContenedor } from './contenedor.js';
import { construirApp } from './app.js';
import { leerEntorno } from './config/env.js';
import { crearPrisma } from './shared/db/prisma.js';

const env = leerEntorno();
const prisma = crearPrisma(env.DATABASE_URL);
const app = await construirApp(crearContenedor(prisma), { jwtSecret: env.JWT_SECRET, corsOrigin: env.CORS_ORIGIN, logger: true });

const cerrar = async () => { await app.close(); await prisma.$disconnect(); process.exit(0); };
process.on('SIGINT', cerrar);
process.on('SIGTERM', cerrar);

await app.listen({ port: env.PORT, host: '0.0.0.0' });
