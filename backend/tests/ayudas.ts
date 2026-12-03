import type { FastifyInstance } from 'fastify';
import { construirApp } from '../src/app.js';
import { crearContenedor } from '../src/contenedor.js';
import { crearPrisma } from '../src/shared/db/prisma.js';
import type { Reloj } from '../src/shared/domain/fecha.js';
import { urlBasePrueba } from './entorno.js';

export const HOY_FIJO = '2026-11-20';
export const relojFijo: Reloj = { hoy: () => HOY_FIJO };

export async function crearEntorno() {
  const prisma = crearPrisma(urlBasePrueba().url);
  const app = await construirApp(crearContenedor(prisma, relojFijo), {
    jwtSecret: 'secreto-de-pruebas-de-al-menos-32-caracteres!!', corsOrigin: 'http://localhost:3000',
  });
  await app.ready();
  const tokens: Record<string, string> = {};
  for (const usuario of ['admin', 'auxiliar', 'analista', 'secretario', 'auditor']) {
    const r = await app.inject({ method: 'POST', url: '/auth/login', payload: { usuario, clave: 'Vial2026!' } });
    tokens[usuario] = r.json().token;
  }
  const llamar = (rol: string | null, method: 'GET' | 'POST' | 'PATCH' | 'DELETE', url: string, payload?: unknown) =>
    app.inject({ method, url, ...(rol ? { headers: { authorization: `Bearer ${tokens[rol]}` } } : {}), ...(payload !== undefined ? { payload: payload as object } : {}) });
  return { app, prisma, tokens, llamar, cerrar: async () => { await app.close(); await prisma.$disconnect(); } };
}

export type Entorno = Awaited<ReturnType<typeof crearEntorno>>;
export type { FastifyInstance };

let contador = 0;
export const radicadoNuevo = () => `TEST-${Date.now().toString(36).toUpperCase()}-${++contador}`;

/** Cuerpo válido de un siniestro IPAT; se pisan campos para provocar cada violación. */
export function siniestroValido(sobre: Record<string, unknown> = {}) {
  return {
    radicado: radicadoNuevo(), fecha: '2026-11-19', hora: '14:30', direccion: 'CARRERA 19 # 10-5', latitud: 6.09, longitud: -75.63,
    clase: 'CHOQUE', diseno: 'TRAMO DE VIA', idBarrio: 3, idVia: 11, idAgente: 7,
    vehiculos: [{ ref: 'v1', claseVehiculo: 'MOTOCICLETA', placa: 'ABC12D', servicio: 'PARTICULAR' }, { ref: 'v2', claseVehiculo: 'AUTOMOVIL' }],
    personas: [
      { vehiculoRef: 'v1', rol: 'CONDUCTOR', edad: 28, sexo: 'HOMBRE', usabaProteccion: true, estado: 'HERIDO' },
      { vehiculoRef: 'v2', rol: 'CONDUCTOR', edad: 45, sexo: 'MUJER', estado: 'ILESO' },
      { rol: 'PEATON', edad: 70, estado: 'ILESO' },
    ],
    hipotesis: ['116', '121'],
    ...sobre,
  };
}
