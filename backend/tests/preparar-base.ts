import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { urlBasePrueba } from './entorno.js';

/**
 * Antes de las pruebas: recrea la base `<nombre>_test` desde el volcado FINAL de la entrega 8
 * (el mismo modelo, restricciones e índices del proyecto). Así cada corrida parte del mismo estado.
 */
export default function preparar() {
  const { nombre, admin } = urlBasePrueba();
  const aqui = dirname(fileURLToPath(import.meta.url));
  const entregas = resolve(aqui, '../../../..');
  const carpeta8 = readdirSync(entregas).find((d) => d.startsWith('Trabajo8'));
  const dump = process.env.DUMP_BASE ?? (carpeta8 ? join(entregas, carpeta8, 'base-final', 'VIAL-BasePoblada-FINAL.sql') : '');
  if (!dump || !existsSync(dump)) throw new Error(`No se encontró el volcado de la base final (${dump}). Defina DUMP_BASE.`);

  const psql = process.env.PSQL ?? (existsSync('/opt/homebrew/opt/postgresql@18/bin/psql') ? '/opt/homebrew/opt/postgresql@18/bin/psql' : 'psql');
  const conexion = ['-h', admin.hostname || 'localhost', '-p', admin.port || '5432', '-U', decodeURIComponent(admin.username)];
  const correr = (args: string[]) => {
    const r = spawnSync(psql, [...conexion, '-v', 'ON_ERROR_STOP=1', '-q', ...args], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`psql falló: ${r.stderr || r.stdout}`);
  };

  correr(['-d', 'postgres', '-c', `DROP DATABASE IF EXISTS "${nombre}" WITH (FORCE)`]);
  correr(['-d', 'postgres', '-c', `CREATE DATABASE "${nombre}" ENCODING 'UTF8' TEMPLATE template0`]);
  correr(['-d', nombre, '-o', '/dev/null', '-f', dump]);
}
