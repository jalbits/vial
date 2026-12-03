import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

// Claves con scrypt (incluido en Node, sin dependencias nativas). Formato: scrypt$sal$hash (base64).
export function hashClave(clave: string): string {
  const sal = randomBytes(16);
  const hash = scryptSync(clave, sal, 32);
  return `scrypt$${sal.toString('base64')}$${hash.toString('base64')}`;
}

export function verificarClave(clave: string, almacenada: string): boolean {
  const [esquema, salB64, hashB64] = almacenada.split('$');
  if (esquema !== 'scrypt' || !salB64 || !hashB64) return false;
  const esperado = Buffer.from(hashB64, 'base64');
  const obtenido = scryptSync(clave, Buffer.from(salB64, 'base64'), esperado.length);
  return timingSafeEqual(esperado, obtenido);
}
