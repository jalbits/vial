import { hashClave } from '../src/shared/auth/clave.js';

// Uso: npm run hash -- "MiClave"   → imprime el hash para pegarlo en usuarios-demo.ts
const clave = process.argv[2];
if (!clave) { console.error('Uso: npm run hash -- "clave"'); process.exit(1); }
console.log(hashClave(clave));
